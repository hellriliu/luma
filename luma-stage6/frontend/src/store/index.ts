import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import libraryReducer from './librarySlice';
import playerReducer from './playerSlice';
import searchReducer from './searchSlice';
import statsReducer from './statsSlice';
import uiReducer from './uiSlice';

/**
 * Фабрика стора: свой экземпляр на каждый рендер провайдера
 * (безопасно для SSR — состояние не делится между запросами).
 */
export const makeStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
      player: playerReducer,
      library: libraryReducer,
      search: searchReducer,
      stats: statsReducer,
      ui: uiReducer,
    },
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
