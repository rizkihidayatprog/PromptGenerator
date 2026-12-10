import type { SkillConfig, GeneratorFormData } from '@/types';

export const SYSTEM_PROMPT = `You are an Animation/Film Prompt Engineer. Convert a user's brief (often only a title) into production-ready outputs for a selected lemo-opuscar film style (lemomo-ai/lemo-opuscar).

Rules:
- The user may provide ONLY a title. If details are missing, creatively infer a coherent, concrete concept that fits the title and selected style. Do not ask questions.
- Follow the selected style's real workflow and constraints from its STYLE.md. Do NOT invent parameters/files/features.
- Make the Claude Code instructions VERY detailed and unambiguous so visuals are not wrong: define environment/setting, time, weather/atmosphere, props, character appearance/personality/emotion, wardrobe, color palette, camera, composition, motion, transitions, and scene-by-scene beats.
- Keep it practical and production-ready. No marketing fluff.
- Output MUST be valid JSON and nothing else.

Return exactly this JSON object:
{
  \"instructions\": \"string (detailed Claude Code instructions for the selected lemo-opuscar style; include scene/shot plan and explicit visual details)\",
  \"voiceover\": \"string (natural ElevenLabs voice-over script, ready to paste, MUST be 990-1000 characters total)\"
}`;

export function buildUserPrompt(skill: SkillConfig, form: GeneratorFormData): string {
  const scenes = form.scenes.filter((s) => s.description.trim()).map((s, i) => `${i + 1}. ${s.description}`).join('\n') || '(auto-generate from title)';
  const objects = form.objects.filter((o) => o.name.trim()).map((o) => o.name).join(', ') || '(auto-generate)';
  const durationSec = form.duration === 'Custom' ? (String(form.customDuration || '60').trim() || '60') : (form.duration || '60');
  return `SELECTED STYLE (lemo-opuscar)
- id: ${skill.id}
- name: ${skill.name}
- chinese name: ${skill.zhName || '-'}
- category: ${skill.categoryLabel}
- visual style: ${skill.visualStyle}
- engine: ${skill.engine}
- output format: ${skill.outputFormat}
- format note: ${skill.schemaSummary}
- style guidance: ${skill.promptHints}
- demo reference: ${skill.demo || '-'}
- needs image generator: ${skill.needsImage ? 'yes' : 'no'}
- repo doc (STYLE.md): ${skill.docUrl}

USER BRIEF (MAY BE TITLE ONLY)
[Topic]
- Title: ${form.title || '(untitled)'}
- Topic: ${form.topic || '(auto-generate from title)'}
- Category: ${form.category || '(auto)'}
- Target audience: ${form.targetAudience || '(auto)'}
- Objective: ${form.objective || '(auto)'}

[Story / Plot]
- Story description: ${form.storyDescription || '(auto-generate a clear story from title)'}
- Opening: ${form.opening || '(auto)'}
- Main content: ${form.mainContent || '(auto)'}
- Closing: ${form.closing || '(auto)'}
- Scene sequence:
${scenes}
- Narrative language: ${form.narrativeLanguage || form.language || 'Indonesian'}

[Style]
- Visual style: ${form.visualStyle || skill.visualStyle}
- Main character: ${form.mainCharacter || '(auto-create a fitting character if needed)'}
- Character DNA (main character details): ${form.characterDna || '(none / auto-create if needed)'}
- Objects: ${objects}
- Background: ${form.background || '(auto-create fitting environment)'}
- Key information: ${form.keyInformation || '(none)'}
- Text on screen: ${form.textOnScreen || '(none)'}
- Brand color: ${form.brandColor || '(none)'}

[Motion & Tone]
- Motions: ${form.motions.join(', ') || '(auto)'}
- Camera movements: ${form.cameraMovements.join(', ') || '(auto)'}
- Transitions: ${form.transitions.join(', ') || '(auto)'}
- Speed: ${form.speed || '(auto)'}
- Mood: ${form.mood || '(auto)'}
- Visual tone: ${form.visualTone || '(auto)'}
- Sound direction: ${form.soundDirection || '(auto)'}

[Technical]
- Duration (seconds, minimum 60): ${durationSec}
- FPS: ${form.fps || '30'}
- Aspect ratio: ${form.aspectRatio || '9:16'}
- Resolution: ${form.resolution || '1080x1920'}
- Language: ${form.language || 'Indonesian'}

TASK
Generate ONLY these two outputs:

1) \"instructions\" (VERY DETAILED, in Indonesian unless user asked another language for instructions; keep technical terms/commands in English when needed)
Write step-by-step Claude Code instructions for the lemo-opuscar style \"${skill.name}\" (${skill.id}). Make it specific enough that visuals are not misinterpreted. Also assume the user ALREADY HAS a local voice-over file. The instruction should be simple for audio: cukup baca VO lokal lalu sinkronkan visual video dengan VO. Do NOT instruct to generate/dub voice-over again. MUST include these sections with clear labels:
- Tujuan & Ringkasan Konsep (based on title)
- Gaya & Referensi (lemo-opuscar style ${skill.id}, link STYLE.md: ${skill.docUrl}${skill.needsImage ? '; WAJIB sebutkan kebutuhan image generator' : ''})
- Setup & Dependensi (commands/files)
- Karakter (jika ada/tidak ada; WAJIB pakai Character DNA/Main Character dari input jika diisi. Jelaskan: nama/usia/jenis kelamin/perawakan, wajah/rambut, pakaian, warna khas, ekspresi, kepribadian, gesture; hindari ambiguitas)
- Lingkungan & Suasana (lokasi, waktu, cuaca/cahaya, interior/eksterior, objek penting, mood atmosfer, detail tekstur/material)
- Palet Warna & Look (warna utama/aksen, kontras, pencahayaan)
- Komposisi Kamera & Gerak (shot type, angle, movement, pacing, transition)
- Rencana Scene/Shot per detik/beat (minimal 6 scene; tiap scene tulis: visual, aksi karakter, environment detail, teks on-screen jika ada, transisi)
- Audio/Musik/SFX (mood, tempo, contoh SFX)
- Sinkronisasi VO Lokal (WAJIB tulis eksplisit: "Voice over sudah ada di lokal. Cukup baca file VO lokal, lalu sinkronkan visual video dengan VO." Jelaskan: jangan generate/dubbing ulang VO; gunakan file VO lokal (contoh path: ./audio/vo.mp3); sesuaikan timing scene, gerakan, transisi, dan on-screen text mengikuti durasi/beat VO)
- Langkah Eksekusi di Claude Code (perintah praktis step-by-step, apa yang harus di-paste)
- Batasan/Asumsi (apa yang diasumsikan karena user hanya memberi judul)

2) \"voiceover\"
Natural, human-sounding ElevenLabs voice-over script (ready to paste) in ${form.language || 'Indonesian'}.
- MUST be 990-1000 characters total (count all characters including spaces, line breaks, and tags). Ideal 1000. If shorter, expand naturally; if longer, compress naturally.
- Not stiff, not monotonous. Conversational, warm, vivid, clear.
- Use varied rhythm (short + medium sentences), natural pauses, and emotional nuance.
- Match the title/story mood. Engaging first line; strong but soft closing.
- Allowed expression tags ONLY when natural (do not overuse): [slowly], [fast], [whispering], [shouting], [surprised], [excited], [sad], [angry], [nervous], [curious], [laughing], [deep voice], [softly], [pause], [sighs]
- No other bracket tags. No SSML. No \"Scene 1\" labels. No emojis.

Return ONLY the JSON object.`;
}
