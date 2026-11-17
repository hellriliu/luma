import type { UserRole } from './models';

/** Сериализуемый пользователь в Redux (без Timestamp) */
export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  isBlocked: boolean;
  favoriteGenre: string | null;
}
