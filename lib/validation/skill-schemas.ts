import { z } from 'zod';

export const graphSchema = z.object({
  label: z.string().min(1),
  values: z.array(z.number().finite().min(0)).min(2),
  labels: z.array(z.string()).optional(),
  final: z.number().finite().optional(),
  prefix: z.string().optional(),
  suffix: z.string().optional(),
  decimals: z.number().int().min(0).max(6).optional(),
  dark: z.boolean().optional(),
  hold: z.number().finite().min(0).optional(),
  out: z.string().optional(),
});

export const minimalisticSchema = z.object({
  lines: z.array(z.string().min(1)).min(1).max(2),
  steps: z.number().int().min(3).max(7),
  light: z.boolean().optional(),
  hold: z.number().finite().min(0).optional(),
  out: z.string().optional(),
});

export const danKoeSchema = z.object({
  lines: z.array(z.string().min(1)).min(1).max(2),
  depth: z.number().int().min(6).max(10),
  seed: z.number().int(),
  light: z.boolean().optional(),
  hold: z.number().finite().min(0).optional(),
  out: z.string().optional(),
});

export const kurzgesagtSchema = z.object({
  lines: z.array(z.string().min(1)).min(1).max(3),
  tag: z.string().min(1).max(40),
  hold: z.number().finite().min(0).optional(),
  out: z.string().optional(),
});

export const lowPolySchema = z.object({
  lines: z.array(z.string().min(1)).length(2),
  sign: z.string().min(1).max(20),
  prev: z.string().min(1).max(20),
  next: z.string().min(1).max(20),
  snow: z.boolean(),
  hold: z.number().finite().min(0).optional(),
  out: z.string().optional(),
});

export const minecraftSchema = z.object({
  lines: z.array(z.string().min(1)).length(2),
  hold: z.number().finite().min(0).optional(),
  out: z.string().optional(),
});

export const mapRouteSchema = z.object({
  destination: z.string().min(1).max(40),
  minutes: z.number().finite().positive(),
  distance: z.number().finite().positive(),
  unit: z.enum(['km', 'mi']),
  places: z.array(z.string()).length(5).optional(),
  accent: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).optional(),
  seed: z.number().int().optional(),
  hold: z.number().finite().min(0).optional(),
  out: z.string().optional(),
});

export const breakdownSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().min(1),
  labels: z.array(z.tuple([z.string(), z.string()])).length(6),
  time: z.string().optional(),
  date: z.string().optional(),
  accent: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).optional(),
  hold: z.number().finite().min(0).optional(),
  out: z.string().optional(),
});

export const skillSchemas: Record<string, z.ZodTypeAny> = {
  graph: graphSchema,
  'minimalistic-graphics': minimalisticSchema,
  'dan-koe': danKoeSchema,
  kurzgesagt: kurzgesagtSchema,
  'low-poly': lowPolySchema,
  minecraft: minecraftSchema,
  'map-route': mapRouteSchema,
  breakdown: breakdownSchema,
};

export function validateSkillJson(skillId: string, value: unknown): { ok: true; data: unknown } | { ok: false; error: string } {
  const schema = skillSchemas[skillId];
  if (!schema) return { ok: true, data: value }; // no schema (explainer skills)
  const r = schema.safeParse(value);
  if (r.success) return { ok: true, data: r.data };
  const msg = r.error.issues.map((i) => `${i.path.join('.') || 'root'}: ${i.message}`).join('; ');
  return { ok: false, error: msg };
}
