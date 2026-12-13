import { useMemo, useState } from 'react';
import { useSnackbar } from 'notistack';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Skeleton from '@mui/material/Skeleton';
import { AdminNav } from '@/components/admin/AdminNav';
import { AdminTable, type Column } from '@/components/admin/AdminTable';
import styles from '@/components/admin/Admin.module.scss';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { LoadError } from '@/components/common/LoadError';
import { PageMeta } from '@/components/common/PageMeta';
import { useAsyncData } from '@/hooks/useAsyncData';
import { ru } from '@/i18n/ru';
import { listUsers, setUserBlocked, setUserRole } from '@/lib/adminService';
import { useAppSelector } from '@/store/hooks';
import type { AdminUser } from '@/types/admin';
import type { UserRole } from '@/types/models';

const LIST_LIMIT = 500;
const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });

type ActionKind = 'block' | 'unblock' | 'makeAdmin' | 'makeUser';
interface PendingAction {
  user: AdminUser;
  kind: ActionKind;
}

/** Управление пользователями: просмотр, блокировка, смена роли (Security Rules: не у себя) */
export function AdminUsersPage() {
  const { enqueueSnackbar } = useSnackbar();
  const myUid = useAppSelector((state) => state.auth.user?.uid ?? null);
  const { data, loading, error, reload } = useAsyncData(listUsers, []);
  // Мгновенное отображение изменений до следующей перезагрузки списка
  const [overrides, setOverrides] = useState<Record<string, Partial<AdminUser>>>({});
  const [pending, setPending] = useState<PendingAction | null>(null);

  const rows = useMemo(() => (data ?? []).map((u) => ({ ...u, ...overrides[u.uid] })), [data, overrides]);

  const apply = async (action: PendingAction): Promise<void> => {
    const { user, kind } = action;
    const change: Partial<AdminUser> =
      kind === 'block' ? { isBlocked: true } : kind === 'unblock' ? { isBlocked: false } : { role: (kind === 'makeAdmin' ? 'admin' : 'user') satisfies UserRole };
    setOverrides((prev) => ({ ...prev, [user.uid]: { ...prev[user.uid], ...change } }));
    try {
      if (kind === 'block' || kind === 'unblock') await setUserBlocked(user.uid, kind === 'block');
      else await setUserRole(user.uid, kind === 'makeAdmin' ? 'admin' : 'user');
      enqueueSnackbar(ru.admin.users.updated, { variant: 'success' });
    } catch {
      // откат: убираем изменение из локального отображения
      setOverrides((prev) => {
        const { [user.uid]: _removed, ...rest } = prev;
        return rest;
      });
      enqueueSnackbar(ru.admin.users.failed, { variant: 'error' });
    }
  };

  const columns: ReadonlyArray<Column<AdminUser>> = [
    { header: ru.admin.users.name, render: (u) => u.displayName || '—' },
    { header: ru.admin.users.email, render: (u) => u.email },
    {
      header: ru.admin.users.role,
      render: (u) => (
        <Chip size="small" color={u.role === 'admin' ? 'primary' : 'default'} label={u.role === 'admin' ? ru.admin.users.roleAdmin : ru.admin.users.roleUser} />
      ),
    },
    {
      header: ru.admin.users.status,
      render: (u) => (
        <Chip size="small" color={u.isBlocked ? 'error' : 'success'} variant="outlined" label={u.isBlocked ? ru.admin.users.blocked : ru.admin.users.active} />
      ),
    },
    { header: ru.admin.users.registered, render: (u) => (u.createdAtMs > 0 ? dateFormat.format(u.createdAtMs) : '—') },
  ];

  const dialog = pending === null ? null : dialogTexts(pending);

  return (
    <div className={styles.page}>
      <PageMeta title={ru.admin.nav.users} />
      <h1 className={styles.title}>{ru.admin.title}</h1>
      <AdminNav />

      <div className={styles.block}>
        {data === null && loading ? (
          <Skeleton variant="rounded" height={320} aria-busy="true" />
        ) : data === null ? (
          <LoadError message={error ?? ru.admin.common.loadFailed} onRetry={reload} />
        ) : (
          <AdminTable
            rows={rows}
            columns={columns}
            getKey={(u) => u.uid}
            searchText={(u) => `${u.displayName} ${u.email}`}
            searchPlaceholder={ru.admin.users.searchPlaceholder}
            limit={LIST_LIMIT}
            renderActions={(u) =>
              u.uid === myUid ? (
                <span className={styles.muted}>{ru.admin.users.you}</span>
              ) : (
                <>
                  <Button size="small" onClick={() => setPending({ user: u, kind: u.isBlocked ? 'unblock' : 'block' })}>
                    {u.isBlocked ? ru.admin.users.unblock : ru.admin.users.block}
                  </Button>
                  <Button size="small" onClick={() => setPending({ user: u, kind: u.role === 'admin' ? 'makeUser' : 'makeAdmin' })}>
                    {u.role === 'admin' ? ru.admin.users.makeUser : ru.admin.users.makeAdmin}
                  </Button>
                </>
              )
            }
          />
        )}
      </div>

      <ConfirmDialog
        open={pending !== null}
        title={dialog?.title ?? ''}
        text={dialog?.text ?? ''}
        confirmLabel={ru.admin.users.confirm}
        onClose={() => setPending(null)}
        onConfirm={() => {
          const action = pending;
          setPending(null);
          if (action !== null) void apply(action);
        }}
      />
    </div>
  );
}

function dialogTexts({ user, kind }: PendingAction): { title: string; text: string } {
  const name = user.displayName || user.email;
  switch (kind) {
    case 'block':
      return { title: ru.admin.users.blockTitle(name), text: ru.admin.users.blockText };
    case 'unblock':
      return { title: ru.admin.users.unblockTitle(name), text: '' };
    case 'makeAdmin':
      return { title: ru.admin.users.roleTitle(name), text: ru.admin.users.roleTextAdmin };
    case 'makeUser':
      return { title: ru.admin.users.roleTitle(name), text: ru.admin.users.roleTextUser };
  }
}
