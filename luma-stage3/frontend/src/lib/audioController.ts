/**
 * Единственный HTMLAudioElement приложения. Живёт вне React, поэтому
 * не пересоздаётся при навигации и музыка не прерывается (ТЗ 4.1.1 «д»).
 * Вызывать только на клиенте (в эффектах/обработчиках).
 */
let audio: HTMLAudioElement | null = null;

export function getAudio(): HTMLAudioElement {
  if (audio === null) {
    audio = new Audio();
    audio.preload = 'metadata';
  }
  return audio;
}

/** Перемотка в секундах (в исходнике — pygame.play(start=...), здесь точный currentTime) */
export function seekTo(seconds: number): void {
  if (!Number.isFinite(seconds)) return;
  getAudio().currentTime = Math.max(0, seconds);
}

/** Полная остановка и сброс источника (выход из аккаунта) */
export function stopAudio(): void {
  const element = getAudio();
  element.pause();
  if (element.getAttribute('src')) {
    element.removeAttribute('src');
    element.load();
  }
}
