# PromptGenerator (Animation Prompt Generator)

Web app Next.js untuk generate **Claude Code Instructions + Voice Over (ElevenLabs)** berbasis **lemo-opuscar film styles** (https://github.com/lemomo-ai/lemo-opuscar).

## Fitur
- Pilih film style lemo-opuscar (99 style, dari katalog style)
- Isi form singkat (bisa judul saja, ide/alur bisa auto-generate)
- Generate output: **Voice Over (ElevenLabs)** + **Claude Code Instructions**
- BYOK (API key user): OpenAI / Gemini / Anthropic / compatible (key tidak disimpan server)
- History lokal + sinkron Firestore (fallback lokal jika Firestore tidak tersedia)
- Export/copy hasil

## Jalankan Lokal
```bash
npm install
npm run dev
```
Buka http://localhost:3000

## Deploy (Netlify)
Project ini sudah disiapkan untuk Netlify (Next.js plugin).
- Build command: `npm run build`
- Publish: `.next` (ditangani plugin)
- Config: `netlify.toml`

## Catatan
- Style source: https://github.com/lemomo-ai/lemo-opuscar (STYLE.md per style)
- Beberapa style butuh image generator saat produksi.
