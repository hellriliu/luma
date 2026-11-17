import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthUser } from '@/types/auth';
import type { RootState } from './index';

export type AuthStatus = 'initializing' | 'authenticated' | 'unauthenticated';

export interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  /** Причина принудительного выхода (блокировка, нет профиля) — показывается на /login */
  error: string | null;
}

const initialState: AuthState = { status: 'initializing', user: null, error: null };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /** user=null — не авторизован. Ошибка при выходе сохраняется, чтобы показать её на /login */
    setAuthUser(state, action: PayloadAction<AuthUser | null>) {
      state.user = action.payload;
      state.status = action.payload === null ? 'unauthenticated' : 'authenticated';
      if (action.payload !== null) state.error = null;
    },
    setAuthError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
  },
});

export const { setAuthUser, setAuthError } = authSlice.actions;
export default authSlice.reducer;

export const selectAuthStatus = (state: RootState): AuthStatus => state.auth.status;
export const selectAuthUser = (state: RootState): AuthUser | null => state.auth.user;
export const selectIsAdmin = (state: RootState): boolean => state.auth.user?.role === 'admin';
