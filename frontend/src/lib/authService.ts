import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { getFirebase } from './firebase';

export interface RegisterInput {
  displayName: string;
  email: string;
  password: string;
  favoriteGenre: string | null;
}

/**
 * Регистрация: пароль хешируется Firebase Auth; в Firestore сохраняется минимум данных
 * (152-ФЗ) и отметка о согласии на обработку ПДн (consentAt). Роль всегда 'user' —
 * правила Firestore не позволяют создать иную.
 */
export async function registerUser(input: RegisterInput): Promise<void> {
  const { auth, db } = getFirebase();
  const credential = await createUserWithEmailAndPassword(auth, input.email, input.password);
  const user = credential.user;
  try {
    await updateProfile(user, { displayName: input.displayName });
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      email: user.email ?? input.email,
      displayName: input.displayName,
      role: 'user',
      isBlocked: false,
      createdAt: serverTimestamp(),
      consentAt: serverTimestamp(),
      favoriteGenre: input.favoriteGenre,
    });
  } catch (error) {
    // Без профиля в Firestore аккаунт бесполезен — откатываем создание
    await deleteUser(user).catch(() => undefined);
    throw error;
  }
}

export async function loginUser(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(getFirebase().auth, email, password);
}

export async function logoutUser(): Promise<void> {
  await signOut(getFirebase().auth);
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(getFirebase().auth, email);
}

/** Пользователь может менять только имя и любимый жанр (Security Rules) */
export async function updateUserSettings(
  uid: string,
  values: { displayName: string; favoriteGenre: string | null },
): Promise<void> {
  await updateDoc(doc(getFirebase().db, 'users', uid), {
    displayName: values.displayName,
    favoriteGenre: values.favoriteGenre,
  });
}
