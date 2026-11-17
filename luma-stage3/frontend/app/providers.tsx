'use client';

import { useRef, type ReactNode } from 'react';
import { Provider as ReduxProvider } from 'react-redux';
import { HelmetProvider } from 'react-helmet-async';
import { SnackbarProvider } from 'notistack';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { AuthListener } from '@/components/auth/AuthListener';
import { makeStore, type AppStore } from '@/store';
import { muiTheme } from '@/theme/muiTheme';

/**
 * Глобальные провайдеры (живут выше роутера, поэтому состояние плеера
 * не сбрасывается при навигации): MUI + SSR-кэш стилей, Redux, Helmet, toast.
 */
export function Providers({ children }: { children: ReactNode }) {
  const storeRef = useRef<AppStore | null>(null);
  if (storeRef.current === null) {
    storeRef.current = makeStore();
  }

  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={muiTheme}>
        <CssBaseline />
        <ReduxProvider store={storeRef.current}>
          <HelmetProvider>
            <SnackbarProvider maxSnack={3} autoHideDuration={3000} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
              <AuthListener />
              {children}
            </SnackbarProvider>
          </HelmetProvider>
        </ReduxProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
