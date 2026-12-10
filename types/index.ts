export type SkillCategory = string;

export interface SkillConfig {
  id: string;
  name: string;
  zhName?: string;
  description: string;
  category: SkillCategory;
  categoryLabel: string;
  visualStyle: string;
  engine: string;
  outputFormat: string;
  supportsJson: boolean;
  schemaSummary: string;
  requirements: string[];
  useCases: string[];
  docUrl: string;
  repoPath: string;
  aliasOf?: string;
  promptHints: string;
  demo?: string;
  needsImage?: boolean;
}

export type ProviderId = 'openai' | 'anthropic' | 'gemini' | 'compatible';

export interface AISettings {
  provider: ProviderId;
  model: string;
  baseUrl?: string;
}

export interface GenerateRequest {
  provider: ProviderId;
  apiKey: string;
  model: string;
  baseUrl?: string;
  skillId: string;
  form: GeneratorFormData;
}

export interface SceneItem { id: string; description: string; }
export interface ObjectItem { id: string; name: string; }

export interface GeneratorFormData {
  title: string;
  topic: string;
  category: string;
  targetAudience: string;
  objective: string;
  storyDescription: string;
  opening: string;
  mainContent: string;
  closing: string;
  scenes: SceneItem[];
  narrativeLanguage: string;
  skillId: string;
  visualStyle: string;
  referenceDescription: string;
  customStyle: string;
  mainCharacter: string;
  characterDna: string;
  objects: ObjectItem[];
  background: string;
  keyInformation: string;
  textOnScreen: string;
  brandColor: string;
  referenceAssets: string;
  motions: string[];
  cameraMovements: string[];
  transitions: string[];
  speed: string;
  mood: string;
  visualTone: string;
  soundDirection: string;
  engine: string;
  duration: string;
  customDuration: string;
  fps: string;
  aspectRatio: string;
  resolution: string;
  outputFormat: string;
  language: string;
}

export interface GenerateResult {
  prompt: string;
  json: string | null;
  jsonValid: boolean;
  jsonError?: string;
  instructions: string;
  voiceover: string;
  skillId: string;
  skillName: string;
  title: string;
  createdAt: string;
}

export interface HistoryItem extends GenerateResult {
  id: string;
}
