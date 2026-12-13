import type { UserRole } from './models';

/** Пользователь в списке админ-панели */
export interface AdminUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  isBlocked: boolean;
  createdAtMs: number;
}

/** Запись коллекции errors (мониторинг) */
export interface ErrorRecord {
  id: string;
  userId: string;
  message: string;
  route: string;
  createdAtMs: number;
}
