import { configureStore } from '@reduxjs/toolkit';
import libraryReducer from './librarySlice';
import playerReducer from './playerSlice';
import uiReducer from './uiSlice';

/**
 * Фабрика стора: свой экземпляр на каждый рендер провайдера
 * (безопасно для SSR — состояние не делится между запросами).
 * Слайсы auth, search, stats появятся на Этапах 3 и 6.
 */
export const makeStore = () =>
  configureStore({
    reducer: {
      player: playerReducer,
      library: libraryReducer,
      ui: uiReducer,
    },
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
