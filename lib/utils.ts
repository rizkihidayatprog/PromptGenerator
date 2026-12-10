import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export function safeFilename(name: string) {
  return (name || 'animation-prompt')
    .toLowerCase()
    .replace(/[^a-z0-9\-_\s]+/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80) || 'animation-prompt';
}

export function downloadBlob(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}


export async function readJsonSafe(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    const snippet = (text || '').slice(0, 120).replace(/\s+/g, ' ').trim();
    throw new Error(
      'Server tidak mengembalikan JSON (kemungkinan endpoint API tidak tersedia di hosting ini / masih deploy versi lama). ' +
      (snippet ? 'Respons: ' + snippet : '')
    );
  }
}
