import { FirebaseError } from 'firebase/app';
import { ru } from '@/i18n/ru';
import { FIREBASE_NOT_CONFIGURED } from './firebase';

/** Понятные сообщения об ошибках Firebase на русском */
export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message === FIREBASE_NOT_CONFIGURED) {
    return ru.authErrors.notConfigured;
  }
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-login-credentials':
        return ru.authErrors.invalidCredentials;
      case 'auth/email-already-in-use':
        return ru.authErrors.emailInUse;
      case 'auth/weak-password':
        return ru.authErrors.weakPassword;
      case 'auth/invalid-email':
        return ru.authErrors.invalidEmail;
      case 'auth/too-many-requests':
        return ru.authErrors.tooManyRequests;
      case 'auth/network-request-failed':
      case 'unavailable':
        return ru.authErrors.network;
      case 'auth/user-disabled':
        return ru.authErrors.blocked;
      case 'auth/requires-recent-login':
        return ru.authErrors.recentLogin;
      case 'permission-denied':
        return ru.authErrors.permission;
      default:
        return ru.authErrors.unknown;
    }
  }
  return ru.authErrors.unknown;
}
