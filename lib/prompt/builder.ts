import type { SkillConfig, GeneratorFormData } from '@/types';

export const SYSTEM_PROMPT = `You are an Animation Prompt Engineer. Convert a user's brief into production-ready outputs for a selected Claude animation skill from artemnovitckii/claude-animation-skills.

Rules:
- Follow the selected skill's real workflow and constraints. Do NOT invent parameters/files/features.
- Adapt the brief to the skill. If a choice conflicts, use the skill-compatible default and note it briefly in instructions.
- Keep it clear and practical. No marketing fluff.
- Output MUST be valid JSON and nothing else.

Return exactly this JSON object:
{
  "instructions": "string (Claude Code instructions for the selected skill: setup, files, commands, what to paste; include a concise scene/animation plan)",
  "voiceover": "string (natural ElevenLabs voice-over script, ready to paste; may include allowed expression tags like [softly], [pause])"
}`;

export function buildUserPrompt(skill: SkillConfig, form: GeneratorFormData): string {
  const scenes = form.scenes.filter((s) => s.description.trim()).map((s, i) => `${i + 1}. ${s.description}`).join('\n') || '(none)';
  const objects = form.objects.filter((o) => o.name.trim()).map((o) => o.name).join(', ') || '(none)';
  const durationSec = form.duration === 'Custom' ? (String(form.customDuration || '60').trim() || '60') : (form.duration || '60');
  return `SELECTED SKILL
- id: ${skill.id}
- name: ${skill.name}
- category: ${skill.categoryLabel}
- visual style: ${skill.visualStyle}
- engine: ${skill.engine}
- output format: ${skill.outputFormat}
- schema/format: ${skill.schemaSummary}
- skill guidance: ${skill.promptHints}
- repo doc: ${skill.docUrl}

USER BRIEF
[Topic]
- Title: ${form.title}
- Topic: ${form.topic}
- Category: ${form.category}
- Target audience: ${form.targetAudience || '(not specified)'}
- Objective: ${form.objective || '(not specified)'}

[Story / Plot]
- Story description: ${form.storyDescription}
- Opening: ${form.opening || '(not specified)'}
- Main content: ${form.mainContent || '(not specified)'}
- Closing: ${form.closing || '(not specified)'}
- Scene sequence:
${scenes}
- Narrative language: ${form.narrativeLanguage || form.language || '(not specified)'}

[Style]
- Visual style: ${form.visualStyle || skill.visualStyle}
- Main character: ${form.mainCharacter || '(none)'}
- Objects: ${objects}
- Background: ${form.background || '(none)'}
- Key information: ${form.keyInformation || '(none)'}
- Text on screen: ${form.textOnScreen || '(none)'}
- Brand color: ${form.brandColor || '(none)'}

[Motion & Tone]
- Motions: ${form.motions.join(', ') || '(not specified)'}
- Camera movements: ${form.cameraMovements.join(', ') || '(not specified)'}
- Transitions: ${form.transitions.join(', ') || '(not specified)'}
- Speed: ${form.speed || '(not specified)'}
- Mood: ${form.mood || '(not specified)'}
- Visual tone: ${form.visualTone || '(not specified)'}
- Sound direction: ${form.soundDirection || '(not specified)'}

[Technical]
- Duration (seconds, minimum 60): ${durationSec}
- FPS: ${form.fps || '30'}
- Aspect ratio: ${form.aspectRatio || '9:16'}
- Resolution: ${form.resolution || '1080x1920'}
- Language: ${form.language || 'Indonesian'}

TASK
Generate ONLY these two outputs:
- "instructions": step-by-step Claude Code instructions for ${skill.name} (setup, files, commands, what to paste). Include a concise scene/animation plan so it is usable on its own. Mention any skill constraint/conflict you resolved.
- "voiceover": natural, human-sounding ElevenLabs voice-over script (ready to paste) in the selected Language/Narrative language. Conversational, warm, clear, not robotic. Short-to-medium sentences, natural line breaks, smooth transitions. Match mood and target audience. Engaging first line; end with a soft CTA aligned to the objective when appropriate. Make the script length appropriate for the requested duration (minimum 60 seconds when duration >= 60).
  Use expression/direction tags inline from this allowed list ONLY when they fit naturally (do not overuse): [slowly], [fast], [whispering], [shouting], [surprised], [excited], [sad], [angry], [nervous], [curious], [laughing], [deep voice], [softly], [pause], [sighs].
  Do not use any other bracket tags. No SSML, no "Scene 1" labels.
Return ONLY the JSON object.`;
}
