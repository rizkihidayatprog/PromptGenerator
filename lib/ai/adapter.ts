import type { ProviderId } from '@/types';

export interface ProviderCallInput {
  provider: ProviderId;
  apiKey: string;
  model: string;
  baseUrl?: string;
  system: string;
  user: string;
  jsonMode?: boolean;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

function ensure(v: string | undefined, name: string) {
  if (!v || !v.trim()) throw new Error(`${name} wajib diisi.`);
  return v.trim();
}

function normalizeBaseUrl(url?: string) {
  if (!url) return '';
  return url.trim().replace(/\/+$/, '');
}

function openAIChatCompletionsUrl(baseUrl?: string) {
  const raw = normalizeBaseUrl(baseUrl) || 'https://api.openai.com/v1';
  if (/\/chat\/completions$/i.test(raw)) return raw;
  if (/\/v1$/i.test(raw)) return raw + '/chat/completions';
  // if user passed host root, assume /v1
  if (!/\/v1(\/|$)/i.test(raw)) return raw + '/v1/chat/completions';
  return raw + '/chat/completions';
}

async function callOpenAI(input: ProviderCallInput): Promise<string> {
  const url = openAIChatCompletionsUrl(input.baseUrl);
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), input.timeoutMs ?? 90000);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${input.apiKey}`,
      },
      body: JSON.stringify({
        model: input.model,
        temperature: input.temperature ?? 0.7,
        max_tokens: input.maxTokens ?? 2200,
        messages: [
          { role: 'system', content: input.system },
          { role: 'user', content: input.user },
        ],
        ...(input.jsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
  } finally { clearTimeout(t); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as any)?.error?.message || (data as any)?.message || `OpenAI error (${res.status})`;
    throw new Error(msg);
  }
  const text = (data as any)?.choices?.[0]?.message?.content;
  if (!text || typeof text !== 'string') throw new Error('Respons AI kosong.');
  return text;
}

function anthropicMessagesUrl(baseUrl?: string) {
  const raw = normalizeBaseUrl(baseUrl) || 'https://api.anthropic.com';
  if (/\/v1\/messages$/i.test(raw)) return raw;
  if (/\/v1$/i.test(raw)) return raw + '/messages';
  // common case: https://api.anthropic.com or https://gateway.../anthropic
  return raw + '/v1/messages';
}

async function callAnthropic(input: ProviderCallInput): Promise<string> {
  const url = anthropicMessagesUrl(input.baseUrl);
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), input.timeoutMs ?? 90000);
  const makeHeaders = (authMode: 'x-api-key' | 'bearer') => {
    const h: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'anthropic-version': '2023-06-01',
      'User-Agent': 'AnimationPromptGenerator/1.0',
    };
    if (authMode === 'bearer') h['Authorization'] = `Bearer ${input.apiKey}`;
    else h['x-api-key'] = input.apiKey;
    // Some gateways accept either; include both on primary attempt.
    if (authMode === 'x-api-key') h['Authorization'] = `Bearer ${input.apiKey}`;
    return h;
  };

  const doReq = async (authMode: 'x-api-key' | 'bearer') => {
    return await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: makeHeaders(authMode),
      body: JSON.stringify({
        model: input.model,
        max_tokens: input.maxTokens ?? 2200,
        temperature: input.temperature ?? 0.7,
        system: input.system,
        messages: [{ role: 'user', content: input.user }],
      }),
    });
  };

  let res: Response;
  let data: any = {};
  let rawText = '';
  try {
    res = await doReq('x-api-key');
    rawText = await res.text().catch(() => '');
    try { data = rawText ? JSON.parse(rawText) : {}; } catch { data = {}; }
    // Fallback for gateways that only accept Bearer auth format
    if (!res.ok && (res.status === 401 || res.status === 403)) {
      const msg0 = String((data as any)?.error?.message || (data as any)?.message || rawText || '');
      if (/auth|key|unauthor|forbidden|token/i.test(msg0) || msg0 || res.status === 403) {
        const res2 = await doReq('bearer');
        const rawText2 = await res2.text().catch(() => '');
        let data2: any = {};
        try { data2 = rawText2 ? JSON.parse(rawText2) : {}; } catch { data2 = {}; }
        if (res2.ok) { res = res2; data = data2; rawText = rawText2; }
        else if ((data2 as any)?.error || (data2 as any)?.message || rawText2) { res = res2; data = data2; rawText = rawText2; }
      }
    }
  } finally { clearTimeout(t); }

  if (!res.ok) {
    const rawSnippet = (rawText || '').slice(0, 260).replace(/\s+/g, ' ').trim();
    const msg = (data as any)?.error?.message || (data as any)?.message || (data as any)?.error?.type || rawSnippet || `Anthropic error (${res.status})`;
    const cloudflareBlocked = /just a moment|cloudflare|cf-mitigated|challenge-platform|attention required/i.test(rawText || '') || /just a moment|cloudflare/i.test(msg);
    if (cloudflareBlocked) {
      throw new Error(`Request diblokir Cloudflare (${res.status}) saat akses endpoint Anthropic gateway. Ini biasanya bukan salah API key, tapi proteksi anti-bot/WAF gateway memblokir request server. Coba: 1) gunakan Provider "OpenAI-Compatible" jika gateway menyediakan endpoint /v1, 2) minta pemilik gateway whitelist endpoint API / nonaktifkan challenge untuk API, 3) pakai provider resmi (Anthropic/OpenAI/Gemini). Endpoint: ${url}`);
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error(`API key/token ditolak (${res.status}) oleh endpoint Anthropic: ${msg}. Cek: 1) token/key benar & aktif (jangan pakai "Bearer " di input), 2) Base URL gateway benar (contoh: https://gateway.bizkyy.com/anthropic, tanpa /v1), 3) model tersedia untuk key ini, 4) saldo/quota gateway cukup. Jika gateway ini sebenarnya OpenAI-compatible, ganti Provider ke "OpenAI-Compatible" dan Base URL ke endpoint /v1 yang sesuai. Endpoint: ${url}`);
    }
    throw new Error(`Anthropic API error (${res.status}): ${msg} (Endpoint: ${url})`);
  }
  const blocks = (data as any)?.content;
  const text = Array.isArray(blocks) ? blocks.filter((b: any) => b?.type === 'text').map((b: any) => b.text).join('\n') : '';
  if (!text) throw new Error('Respons AI kosong.');
  return text;
}

async function callGemini(input: ProviderCallInput): Promise<string> {
  const base = normalizeBaseUrl(input.baseUrl) || 'https://generativelanguage.googleapis.com';
  const model = encodeURIComponent(input.model);
  const url = `${base}/v1beta/models/${model}:generateContent?key=${encodeURIComponent(input.apiKey)}`;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), input.timeoutMs ?? 90000);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: input.system }] },
        contents: [{ role: 'user', parts: [{ text: input.user }] }],
        generationConfig: {
          temperature: input.temperature ?? 0.7,
          maxOutputTokens: input.maxTokens ?? 2200,
          ...(input.jsonMode ? { responseMimeType: 'application/json' } : {}),
        },
      }),
    });
  } finally { clearTimeout(t); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as any)?.error?.message || (data as any)?.message || `Gemini error (${res.status})`;
    throw new Error(msg);
  }
  const parts = (data as any)?.candidates?.[0]?.content?.parts;
  const text = Array.isArray(parts) ? parts.map((p: any) => p?.text || '').join('') : '';
  if (!text) throw new Error('Respons AI kosong.');
  return text;
}

export async function callProvider(input: ProviderCallInput): Promise<string> {
  const cleanKey = ensure(input.apiKey, 'API Key').replace(/^Bearer\s+/i, '').trim();
  const payload: ProviderCallInput = {
    ...input,
    apiKey: cleanKey,
    model: ensure(input.model, 'Model'),
    system: input.system,
    user: input.user,
  };
  try {
    switch (input.provider) {
      case 'openai':
      case 'compatible':
        return await callOpenAI(payload);
      case 'anthropic':
        return await callAnthropic(payload);
      case 'gemini':
        return await callGemini(payload);
      default:
        throw new Error('Provider tidak didukung.');
    }
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new Error('Request ke AI timeout. Coba lagi atau gunakan model yang lebih cepat (mis. Gemini Flash).');
    throw e;
  }
}

function tryParseJsonLoose(input: string): unknown | null {
  const t = input.trim();
  if (!t) return null;
  try { return JSON.parse(t); } catch {}
  const noTrail = t.replace(/,\s*([}\]])/g, '$1');
  if (noTrail !== t) {
    try { return JSON.parse(noTrail); } catch {}
  }
  return null;
}

export function extractJsonObject(text: string): unknown {
  const trimmed = String(text || '').trim();
  if (!trimmed) throw new Error('Output AI kosong / bukan JSON.');

  const direct = tryParseJsonLoose(trimmed);
  if (direct !== null) return direct;

  const fences = Array.from(trimmed.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi));
  for (const m of fences) {
    const parsed = tryParseJsonLoose(m[1] || '');
    if (parsed !== null) return parsed;
  }

  const starts: number[] = [];
  for (let i = 0; i < trimmed.length; i++) if (trimmed[i] === '{') starts.push(i);
  for (const startPos of starts) {
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let i = startPos; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (inStr) {
        if (esc) { esc = false; continue; }
        if (ch === '\\') { esc = true; continue; }
        if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') { inStr = true; continue; }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          const slice = trimmed.slice(startPos, i + 1);
          const parsed = tryParseJsonLoose(slice);
          if (parsed !== null) return parsed;
          break;
        }
      }
    }
  }

  const first = trimmed.indexOf('{');
  const last = trimmed.lastIndexOf('}');
  if (first >= 0 && last > first) {
    const parsed = tryParseJsonLoose(trimmed.slice(first, last + 1));
    if (parsed !== null) return parsed;
  }

  const looksTruncated = /"instructions"\s*:|"voiceover"\s*:/.test(trimmed) && !/\}\s*$/.test(trimmed);
  if (looksTruncated) {
    throw new Error('Output AI terpotong sehingga JSON tidak lengkap. Coba generate lagi, atau pakai model yang lebih stabil (mis. Gemini Flash).');
  }
  throw new Error('Output AI bukan JSON yang valid.');
}
