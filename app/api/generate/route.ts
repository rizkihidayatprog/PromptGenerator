import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSkillById } from '@/lib/skills/registry';
import { SYSTEM_PROMPT, buildUserPrompt } from '@/lib/prompt/builder';
import { callProvider, extractJsonObject } from '@/lib/ai/adapter';
import type { GeneratorFormData } from '@/types';

const bodySchema = z.object({
  provider: z.enum(['openai', 'anthropic', 'gemini', 'compatible']),
  apiKey: z.string().min(10).max(500),
  model: z.string().min(1).max(200),
  baseUrl: z.string().url().optional().or(z.literal('')),
  skillId: z.string().min(1),
  form: z.any(),
});

function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function coerceResult(raw: unknown): { instructions: string; voiceover: string } {
  if (!raw || typeof raw !== 'object') throw new Error('Format output AI tidak dikenali.');
  const obj = raw as Record<string, unknown>;
  const instructions = typeof obj.instructions === 'string' ? obj.instructions.trim() : '';
  const voiceover = typeof obj.voiceover === 'string' ? obj.voiceover.trim() : '';
  if (!instructions) throw new Error('AI tidak menghasilkan instructions.');
  if (!voiceover) throw new Error('AI tidak menghasilkan voice over.');
  return { instructions, voiceover };
}

export async function POST(req: NextRequest) {
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await req.json());
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Request tidak valid.';
    return bad(msg, 400);
  }

  const skill = getSkillById(body.skillId);
  if (!skill) return bad('Skill tidak ditemukan.', 404);

  const form = body.form as GeneratorFormData;
  if (!form?.title) {
    return bad('Judul animasi wajib diisi.', 400);
  }
  // topic/storyDescription may be auto-filled on client; provide safe fallback
  if (!form.topic || !String(form.topic).trim()) form.topic = form.title;
  if (!form.storyDescription || !String(form.storyDescription).trim()) {
    form.storyDescription = `Auto-generate a clear, detailed story concept from the title "${form.title}" only.`;
  }

  const userPrompt = buildUserPrompt(skill, form);

  let text: string;
  try {
    text = await callProvider({
      provider: body.provider,
      apiKey: body.apiKey,
      model: body.model,
      baseUrl: body.baseUrl || undefined,
      system: SYSTEM_PROMPT,
      user: userPrompt,
      jsonMode: true,
      temperature: 0.65,
      maxTokens: 3600,
      timeoutMs: 120000,
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Gagal menghubungi AI provider.';
    const status = /API Key|Unauthorized|401|invalid_api_key/i.test(msg) ? 401 : 502;
    return bad(msg, status);
  }

  let parsed: unknown;
  try {
    parsed = extractJsonObject(text);
  } catch {
    // one controlled repair attempt
    try {
      const repair = await callProvider({
        provider: body.provider,
        apiKey: body.apiKey,
        model: body.model,
        baseUrl: body.baseUrl || undefined,
        system: SYSTEM_PROMPT + '\n\nIMPORTANT: Your previous output was not valid JSON. Return ONLY a valid JSON object matching the required schema.',
        user: userPrompt + '\n\nPrevious invalid output:\n' + text.slice(0, 4000),
        jsonMode: true,
        temperature: 0.2,
        maxTokens: 2800,
        timeoutMs: 90000,
      });
      parsed = extractJsonObject(repair);
    } catch {
      return NextResponse.json({
        error: 'Output AI tidak valid JSON setelah percobaan perbaikan.',
        raw: text.slice(0, 8000),
      }, { status: 422 });
    }
  }

  let result;
  try {
    result = coerceResult(parsed);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Format output AI tidak sesuai.';
    return bad(msg, 422);
  }

  // Enforce VO length (target 990-1000 chars)
  const clampVo = (txt: string) => {
    let t = (txt || '').trim();
    if (t.length > 1000) {
      const cut = t.slice(0, 1000);
      const lastSpace = cut.lastIndexOf(' ');
      t = (lastSpace > 700 ? cut.slice(0, lastSpace) : cut).trim();
    }
    return t;
  };

  if (result.voiceover.length > 1000 || result.voiceover.length < 990) {
    try {
      const fix = await callProvider({
        provider: body.provider,
        apiKey: body.apiKey,
        model: body.model,
        baseUrl: body.baseUrl || undefined,
        system: 'You adjust voice-over scripts. Return ONLY valid JSON: {"voiceover":"..."} . Keep meaning, tone, and natural flow. Total voiceover MUST be 990-1000 characters including spaces and tags. Never below 990, never above 1000. Use only allowed tags if present: [slowly], [fast], [whispering], [shouting], [surprised], [excited], [sad], [angry], [nervous], [curious], [laughing], [deep voice], [softly], [pause], [sighs]. No other bracket tags.',
        user: `Adjust this voiceover to be 990-1000 characters total (ideal 1000, minimum 990). Keep it natural, not stiff.\n\nTITLE: ${form.title}\nCURRENT LENGTH: ${result.voiceover.length}\n\nVOICEOVER:\n${result.voiceover}`,
        jsonMode: true,
        temperature: 0.4,
        maxTokens: 900,
        timeoutMs: 60000,
      });
      const fixParsed = extractJsonObject(fix) as Record<string, unknown>;
      const fixed = typeof fixParsed.voiceover === 'string' ? fixParsed.voiceover.trim() : '';
      if (fixed) result.voiceover = fixed;
    } catch {
      // fallback below
    }
  }
  const padSentence = ' [softly] Hadirkan detail kecil yang terasa nyata, agar pesannya hangat, dekat, dan mudah diingat.';
  for (let i = 0; i < 4; i++) {
    if (result.voiceover.length > 1000) result.voiceover = clampVo(result.voiceover);
    if (result.voiceover.length >= 990) break;
    let t = result.voiceover.trim();
    while (t.length < 990) {
      const rem = 1000 - t.length;
      if (rem >= padSentence.length) t = (t + padSentence).trim();
      else { t = (t + ' Hangat dan bermakna.').trim(); break; }
      if (t.length >= 1000) break;
    }
    result.voiceover = t.length > 1000 ? clampVo(t) : t.trim();
  }
  if (result.voiceover.length > 1000) result.voiceover = clampVo(result.voiceover);

  return NextResponse.json({
    prompt: '',
    json: null,
    jsonValid: true,
    jsonError: null,
    instructions: result.instructions,
    voiceover: result.voiceover || '',
    skillId: skill.id,
    skillName: skill.name,
    title: form.title,
    createdAt: new Date().toISOString(),
  });
}
