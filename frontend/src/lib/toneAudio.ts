/**
 * Демо-звук для проверки без Firebase Storage: адрес трека вида `demo:261.63,329.63:24`
 * (частоты через запятую : длительность в секундах) превращается в WAV, синтезируемый
 * прямо в браузере. Обычные https-адреса возвращаются без изменений.
 */
const SAMPLE_RATE = 8000;
const MAX_SECONDS = 120;
const cache = new Map<string, string>();

function writeString(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
}

function makeToneUrl(frequencies: readonly number[], seconds: number): string {
  const samples = seconds * SAMPLE_RATE;
  const buffer = new ArrayBuffer(44 + samples);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // моно
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  writeString(view, 36, 'data');
  view.setUint32(40, samples, true);

  const fade = SAMPLE_RATE * 0.05;
  for (let i = 0; i < samples; i += 1) {
    const t = i / SAMPLE_RATE;
    let sum = 0;
    for (const f of frequencies) sum += Math.sin(2 * Math.PI * f * t);
    const envelope = Math.min(1, i / fade, (samples - i) / fade);
    view.setUint8(44 + i, Math.round(128 + (sum / frequencies.length) * envelope * 40));
  }
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

export function resolveAudioUrl(url: string): string {
  if (!url.startsWith('demo:')) return url;
  const cached = cache.get(url);
  if (cached !== undefined) return cached;

  const [, frequencyPart = '', secondsPart = ''] = url.split(':');
  const frequencies = frequencyPart
    .split(',')
    .map(Number)
    .filter((f) => Number.isFinite(f) && f > 0);
  if (frequencies.length === 0) return url;

  const seconds = Math.min(MAX_SECONDS, Math.max(1, Math.round(Number(secondsPart)) || 20));
  const made = makeToneUrl(frequencies, seconds);
  cache.set(url, made);
  return made;
}
