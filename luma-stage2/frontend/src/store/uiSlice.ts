import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { layoutSizes } from '@/theme/palette';

export interface UiState {
  leftWidth: number;       // ширина «Моей медиатеки» (десктоп)
  rightWidth: number;      // ширина «Очереди» (десктоп)
  leftDrawerOpen: boolean; // выдвижные панели на мобильных
  rightDrawerOpen: boolean;
}

const initialState: UiState = {
  leftWidth: layoutSizes.panelDefault,
  rightWidth: layoutSizes.panelDefault,
  leftDrawerOpen: false,
  rightDrawerOpen: false,
};

/** Диапазон 200–400px, как в do_resize_left/right исходника */
const clampWidth = (width: number): number =>
  Math.min(layoutSizes.panelMax, Math.max(layoutSizes.panelMin, Math.round(width)));

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setLeftWidth(state, action: PayloadAction<number>) {
      state.leftWidth = clampWidth(action.payload);
    },
    setRightWidth(state, action: PayloadAction<number>) {
      state.rightWidth = clampWidth(action.payload);
    },
    setLeftDrawer(state, action: PayloadAction<boolean>) {
      state.leftDrawerOpen = action.payload;
    },
    setRightDrawer(state, action: PayloadAction<boolean>) {
      state.rightDrawerOpen = action.payload;
    },
  },
});

export const { setLeftWidth, setRightWidth, setLeftDrawer, setRightDrawer } = uiSlice.actions;
export default uiSlice.reducer;
