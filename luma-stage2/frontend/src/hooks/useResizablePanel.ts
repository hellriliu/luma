import { useCallback, type PointerEvent as ReactPointerEvent } from 'react';

interface Options {
  /** Текущая ширина панели */
  width: number;
  onChange: (width: number) => void;
  /** 1 — тянем вправо (левая панель), -1 — тянем влево (правая панель) */
  direction: 1 | -1;
}

/** Ресайз панели перетаскиванием (мышь и касание), диапазон ограничивает слайс ui */
export function useResizablePanel({ width, onChange, direction }: Options) {
  return useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      const handle = event.currentTarget;
      const startX = event.clientX;
      const startWidth = width;
      handle.setPointerCapture(event.pointerId);

      const onMove = (e: PointerEvent): void => {
        onChange(startWidth + direction * (e.clientX - startX));
      };
      const onUp = (e: PointerEvent): void => {
        handle.releasePointerCapture(e.pointerId);
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        handle.removeEventListener('pointercancel', onUp);
      };

      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
      handle.addEventListener('pointercancel', onUp);
    },
    [width, onChange, direction],
  );
}
