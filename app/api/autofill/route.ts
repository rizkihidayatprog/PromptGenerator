import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSkillById } from '@/lib/skills/registry';
import { callProvider, extractJsonObject } from '@/lib/ai/adapter';

const schema = z.object({
  provider: z.enum(['openai', 'anthropic', 'gemini', 'compatible']),
  apiKey: z.string().min(10).max(500),
  model: z.string().min(1).max(200),
  baseUrl: z.string().url().optional().or(z.literal('')),
  skillId: z.string().min(1),
  title: z.string().min(2).max(200),
  category: z.string().optional(),
  targetAudience: z.string().optional(),
  objective: z.string().optional(),
  language: z.string().optional(),
  duration: z.string().optional(),
  mood: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    const skill = getSkillById(body.skillId);
    if (!skill) return NextResponse.json({ error: 'Skill tidak ditemukan.' }, { status: 404 });

    const system = `You are a creative animation strategist. Generate a clear, compelling animation idea from a title.
Return ONLY valid JSON with this exact shape:
{
  "topic": "string (1-3 sentences, specific and concrete)",
  "storyDescription": "string (short but complete story flow from opening to ending, 4-8 sentences, complex enough to animate clearly)",
  "opening": "string",
  "mainContent": "string",
  "closing": "string",
  "scenes": ["scene 1", "scene 2", "scene 3", "scene 4"]
}
Rules:
- Match the selected language.
- Make it practical for the selected lemo-opuscar film style.
- No markdown, no extra keys.`;

    const user = `Title: ${body.title}
Skill: ${skill.name} (${skill.categoryLabel})
Skill style/engine: ${skill.visualStyle} / ${skill.engine}
Category: ${body.category || '-'}
Target audience: ${body.targetAudience || 'General'}
Objective: ${body.objective || '-'}
Mood: ${body.mood || 'Educational'}
Duration: ${body.duration || '60'} seconds (minimum 60)
Language: ${body.language || 'Indonesian'}

Create the best topic idea and a coherent short-but-complex animation storyline for this title.`;

    const text = await callProvider({
      provider: body.provider,
      apiKey: body.apiKey,
      model: body.model,
      baseUrl: body.baseUrl || undefined,
      system,
      user,
      jsonMode: true,
      temperature: 0.5,
      maxTokens: 1400,
      timeoutMs: 60000,
    });

    let parsed: any;
    try { parsed = extractJsonObject(text); }
    catch {
      // repair once
      const repair = await callProvider({
        provider: body.provider, apiKey: body.apiKey, model: body.model, baseUrl: body.baseUrl || undefined,
        system: system + '\nIMPORTANT: Return ONLY valid JSON.',
        user: user + '\n\nPrevious invalid output:\n' + text.slice(0, 3000),
        jsonMode: true,
        temperature: 0.2,
        maxTokens: 1400,
        timeoutMs: 60000,
      });
      parsed = extractJsonObject(repair);
    }

    const topic = String(parsed?.topic || '').trim();
    const storyDescription = String(parsed?.storyDescription || '').trim();
    const opening = String(parsed?.opening || '').trim();
    const mainContent = String(parsed?.mainContent || '').trim();
    const closing = String(parsed?.closing || '').trim();
    const scenes = Array.isArray(parsed?.scenes) ? parsed.scenes.map((s: any) => String(s || '').trim()).filter(Boolean).slice(0, 8) : [];

    if (!topic || !storyDescription) {
      return NextResponse.json({ error: 'AI gagal menghasilkan ide. Coba lagi.' }, { status: 422 });
    }

    return NextResponse.json({ ok: true, topic, storyDescription, opening, mainContent, closing, scenes });
  } catch (e: any) {
    const msg = String(e?.message || 'Gagal membuat ide otomatis.');
    const status = /Unauthorized|401|invalid_api_key|API key not valid|quota|rate/i.test(msg) ? 401 : 400;
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
