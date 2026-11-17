import { useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { ru } from '@/i18n/ru';
import { stopAudio } from '@/lib/audioController';
import { errorMessage } from '@/lib/errors';
import { getFirebase, isFirebaseConfigured } from '@/lib/firebase';
import { mapUser } from '@/lib/firestoreMappers';
import { useAppDispatch } from '@/store/hooks';
import { setAuthError, setAuthUser } from '@/store/authSlice';
import { libraryReset } from '@/store/librarySlice';
import { resetPlayer } from '@/store/playerSlice';

/** Сколько ждать появления профиля в Firestore после входа (мс) */
const PROFILE_TIMEOUT_MS = 10_000;

/**
 * Следит за входом Firebase Auth и за документом users/{uid} в реальном времени:
 * блокировка или смена роли администратором применяются сразу, без перезагрузки.
 * Монтируется в Providers (выше роутера), поэтому работает и на /login, и в приложении.
 */
export function AuthListener(): null {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      dispatch(setAuthError(ru.authErrors.notConfigured));
      dispatch(setAuthUser(null));
      return undefined;
    }

    const { auth, db } = getFirebase();
    let unsubscribeProfile: (() => void) | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const clearTimer = (): void => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
    };

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      unsubscribeProfile?.();
      unsubscribeProfile = null;
      clearTimer();

      if (firebaseUser === null) {
        // Выход: остановить музыку и очистить данные пользователя
        stopAudio();
        dispatch(resetPlayer());
        dispatch(libraryReset());
        dispatch(setAuthUser(null));
        return;
      }

      // При регистрации профиль создаётся чуть позже входа — ждём его
      timer = setTimeout(() => {
        dispatch(setAuthError(ru.authErrors.profileMissing));
        void signOut(auth);
      }, PROFILE_TIMEOUT_MS);

      unsubscribeProfile = onSnapshot(
        doc(db, 'users', firebaseUser.uid),
        (snapshot) => {
          if (!snapshot.exists()) return;
          clearTimer();
          const user = mapUser(firebaseUser.uid, snapshot.data());
          if (user.isBlocked) {
            dispatch(setAuthError(ru.authErrors.blocked));
            void signOut(auth);
            return;
          }
          dispatch(setAuthUser(user));
        },
        (error) => {
          clearTimer();
          dispatch(setAuthError(errorMessage(error)));
          void signOut(auth);
        },
      );
    });

    return () => {
      unsubscribeAuth();
      unsubscribeProfile?.();
      clearTimer();
    };
  }, [dispatch]);

  return null;
}
