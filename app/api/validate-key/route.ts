import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { callProvider } from '@/lib/ai/adapter';



const schema = z.object({
  provider: z.enum(['openai', 'anthropic', 'gemini', 'compatible']),
  apiKey: z.string().min(10).max(500),
  model: z.string().min(1).max(200),
  baseUrl: z.string().url().optional().or(z.literal('')),
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    // minimal cheap test call
    const text = await callProvider({
      provider: body.provider,
      apiKey: body.apiKey,
      model: body.model,
      baseUrl: body.baseUrl || undefined,
      system: 'You are a connection test assistant.',
      user: 'Reply with exactly: OK',
      jsonMode: false,
    });
    return NextResponse.json({ ok: true, message: 'Koneksi berhasil.', sample: String(text).slice(0, 50) });
  } catch (e: any) {
    const msg = String(e?.message || 'Koneksi gagal.');
    const status = /Unauthorized|401|invalid_api_key|API Key/i.test(msg) ? 401 : 400;
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}

