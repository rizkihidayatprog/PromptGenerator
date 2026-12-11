import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const schema = z.object({
  provider: z.enum(['openai', 'anthropic', 'gemini', 'compatible']),
  apiKey: z.string().min(10).max(500),
  baseUrl: z.string().url().optional().or(z.literal('')),
});

function normalizeBaseUrl(url?: string) {
  if (!url) return '';
  return url.trim().replace(/\/+$/, '');
}

function uniq(arr: string[]) { return Array.from(new Set(arr.filter(Boolean))); }

async function listOpenAIModels(apiKey: string, baseUrl?: string) {
  const base = normalizeBaseUrl(baseUrl) || 'https://api.openai.com/v1';
  const res = await fetch(base + '/models', { headers: { Authorization: 'Bearer ' + apiKey } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as any)?.error?.message || (data as any)?.message || 'Gagal mengambil model (' + res.status + ')';
    throw new Error(msg);
  }
  const items = Array.isArray((data as any)?.data) ? (data as any).data : [];
  const ids = items.map((m: any) => String(m?.id || '')).filter(Boolean);
  // prefer chat-capable/common names; keep it simple
  const preferred = ids.filter((id: string) => /gpt|o1|o3|o4|chatgpt|mini|nano/i.test(id));
  return uniq((preferred.length ? preferred : ids).sort());
}

async function listGeminiModels(apiKey: string, baseUrl?: string) {
  const base = normalizeBaseUrl(baseUrl) || 'https://generativelanguage.googleapis.com';
  const url = base + '/v1beta/models?key=' + encodeURIComponent(apiKey) + '&pageSize=200';
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as any)?.error?.message || (data as any)?.message || 'Gagal mengambil model (' + res.status + ')';
    throw new Error(msg);
  }
  const items = Array.isArray((data as any)?.models) ? (data as any).models : [];
  const models = items
    .filter((m: any) => {
      const methods = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      const name = String(m?.name || '');
      if (!methods.includes('generateContent')) return false;
      // exclude non-text / unsuitable models for this app's prompt generation
      if (/(embedding|veo|lyria|aqa|imagen|image|tts|native-audio)/i.test(name)) return false;
      return true;
    })
    .map((m: any) => String(m?.name || '').replace(/^models\//, ''))
    .filter(Boolean);
  // prefer stable text flash/pro models
  const score = (id: string) => {
    let sc = 0;
    if (/2\.5-flash/i.test(id)) sc += 120;
    if (/2\.5-pro/i.test(id)) sc += 110;
    if (/2\.0-flash/i.test(id)) sc += 100;
    if (/1\.5-flash/i.test(id)) sc += 90;
    if (/1\.5-pro/i.test(id)) sc += 85;
    if (/gemini-3/i.test(id)) sc += 70; // may exist but quota/availability varies
    if (/flash/i.test(id)) sc += 20;
    if (/pro/i.test(id)) sc += 10;
    if (/latest/i.test(id)) sc += 5;
    if (/preview|exp/i.test(id)) sc -= 10;
    if (/image|audio|tts/i.test(id)) sc -= 100;
    return -sc;
  };
  return uniq(models.sort((a: string, b: string) => score(a) - score(b) || a.localeCompare(b)));
}

async function listAnthropicModels(apiKey: string, baseUrl?: string) {
  const raw = normalizeBaseUrl(baseUrl) || 'https://api.anthropic.com';
  const url = /\/v1$/i.test(raw) ? raw + '/models' : raw + '/v1/models';
  const headersA = { 'x-api-key': apiKey, 'Authorization': 'Bearer ' + apiKey, 'anthropic-version': '2023-06-01' } as Record<string,string>;
  const headersB = { 'Authorization': 'Bearer ' + apiKey, 'anthropic-version': '2023-06-01' } as Record<string,string>;
  try {
    let res = await fetch(url, { headers: headersA });
    let data = await res.json().catch(() => ({}));
    if (!res.ok && (res.status === 401 || res.status === 403)) {
      const res2 = await fetch(url, { headers: headersB });
      const data2 = await res2.json().catch(() => ({}));
      if (res2.ok) { res = res2; data = data2; }
    }
    if (!res.ok) {
      // fall back to static list when endpoint doesn't support listing
      return staticAnthropicModels();
    }
    const items = Array.isArray((data as any)?.data) ? (data as any).data : [];
    const ids = items.map((m: any) => String(m?.id || '')).filter(Boolean);
    return uniq(ids.length ? ids : staticAnthropicModels());
  } catch {
    return staticAnthropicModels();
  }
}

function staticAnthropicModels() {
  return [
    'claude-sonnet-5-5',
    'claude-haiku-5-5',
    'claude-sonnet-4-20250514',
    'claude-3-7-sonnet-latest',
    'claude-3-5-sonnet-latest',
    'claude-3-5-haiku-latest',
  ];
}

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    let models: string[] = [];
    if (body.provider === 'gemini') {
      models = await listGeminiModels(body.apiKey, body.baseUrl || undefined);
    } else if (body.provider === 'openai' || body.provider === 'compatible') {
      models = await listOpenAIModels(body.apiKey, body.baseUrl || undefined);
    } else if (body.provider === 'anthropic') {
      models = await listAnthropicModels(body.apiKey, body.baseUrl || undefined);
    }
    if (!models.length) throw new Error('Tidak ada model yang ditemukan untuk API key ini.');
    return NextResponse.json({ ok: true, models });
  } catch (e: any) {
    const msg = String(e?.message || 'Gagal mengambil daftar model.');
    const status = /Unauthorized|401|invalid_api_key|API key not valid|permission/i.test(msg) ? 401 : 400;
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
