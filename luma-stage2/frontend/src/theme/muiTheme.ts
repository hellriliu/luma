import { alpha, createTheme } from '@mui/material/styles';
import { palette } from './palette';

/** Тема Material UI, собранная из палитры исходника */
export const muiTheme = createTheme({
  // Брейкпоинт md = 1024px: ниже — мобильная раскладка (ТЗ: ПК от 1024×768)
  breakpoints: { values: { xs: 0, sm: 600, md: 1024, lg: 1280, xl: 1536 } },
  palette: {
    mode: 'dark',
    primary: { main: palette.accent, contrastText: palette.bg },
    secondary: { main: palette.hover },
    background: { default: palette.bg, paper: palette.header },
    text: { primary: palette.text, secondary: palette.textMuted },
    divider: palette.card,
  },
  typography: {
    fontFamily: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
    button: { textTransform: 'none', fontWeight: 700 },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 20 },
        containedPrimary: {
          '&:hover': { backgroundColor: palette.hover, color: palette.text },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          color: palette.textMuted,
          '&:hover': { backgroundColor: palette.card },
        },
      },
    },
    MuiSlider: {
      styleOverrides: {
        root: { color: palette.accent },
        rail: { backgroundColor: palette.card, opacity: 1 },
        thumb: {
          backgroundColor: palette.text,
          '&:hover, &.Mui-focusVisible, &.Mui-active': {
            backgroundColor: palette.hover,
            boxShadow: `0 0 0 8px ${alpha(palette.hover, 0.4)}`,
          },
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { backgroundColor: palette.card },
        bar: { backgroundColor: palette.accent },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: palette.bg,
          backgroundImage: 'none',
          border: `1px solid ${palette.card}`,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: { backgroundColor: palette.sidebar, backgroundImage: 'none' },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: palette.card,
          color: palette.text,
          '& fieldset': { borderColor: 'transparent' },
          '&:hover fieldset': { borderColor: palette.accent },
          '&.Mui-focused fieldset': { borderColor: palette.accent },
        },
      },
    },
    MuiBottomNavigation: {
      styleOverrides: { root: { backgroundColor: palette.sidebar } },
    },
    MuiBottomNavigationAction: {
      styleOverrides: {
        root: {
          color: palette.textMuted,
          '&.Mui-selected': { color: palette.accent },
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: palette.card, color: palette.text },
      },
    },
  },
});
