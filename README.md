# PromptGenerator

Animation Prompt Generator (Next.js) untuk membuat:
- Voice Over natural (siap paste ke ElevenLabs)
- Claude Code Instructions

## Fitur
- Pilih animation skill (dari katalog skill)
- Input cukup judul (topik & alur bisa auto-generate)
- Durasi minimal 60 detik (support custom)
- History lokal / Firebase (opsional)

## Menjalankan lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

## Catatan
- API key AI dimasukkan oleh user di Settings (tidak disimpan di server).
- Jangan commit file `.env*` / secret key.
