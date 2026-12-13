import { useMemo, useState, type ReactNode } from 'react';
import SearchIcon from '@mui/icons-material/Search';
import InputAdornment from '@mui/material/InputAdornment';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import { ru } from '@/i18n/ru';
import { normalizeName } from '@/lib/adminHelpers';
import styles from './Admin.module.scss';

export interface Column<T> {
  header: string;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right';
}

interface Props<T> {
  rows: readonly T[];
  columns: ReadonlyArray<Column<T>>;
  getKey: (row: T) => string;
  /** Текст строки для поиска */
  searchText: (row: T) => string;
  renderActions: (row: T) => ReactNode;
  searchPlaceholder?: string;
  /** Кнопки справа от поиска (например, «Добавить») */
  toolbar?: ReactNode;
  /** Загружено максимальное число записей — предупредить, что список мог быть обрезан */
  limit?: number;
}

/** Таблица админ-панели: поиск, постраничный вывод, действия в строке */
export function AdminTable<T>({
  rows,
  columns,
  getKey,
  searchText,
  renderActions,
  searchPlaceholder = ru.admin.common.search,
  toolbar,
  limit,
}: Props<T>) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(10);

  const filtered = useMemo(() => {
    const needle = normalizeName(search);
    return needle === '' ? rows : rows.filter((row) => normalizeName(searchText(row)).includes(needle));
  }, [rows, search, searchText]);

  const lastPage = Math.max(0, Math.ceil(filtered.length / perPage) - 1);
  const safePage = Math.min(page, lastPage);
  const visible = filtered.slice(safePage * perPage, safePage * perPage + perPage);

  return (
    <div>
      <div className={styles.toolbar}>
        <TextField
          className={styles.grow}
          size="small"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          placeholder={searchPlaceholder}
          slotProps={{
            htmlInput: { 'aria-label': searchPlaceholder },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        {toolbar}
      </div>

      <div className={styles.tableWrap}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                {columns.map((column) => (
                  <TableCell key={column.header} align={column.align ?? 'left'} sx={{ fontWeight: 700 }}>
                    {column.header}
                  </TableCell>
                ))}
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  {ru.admin.common.actions}
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((row) => (
                <TableRow key={getKey(row)} hover>
                  {columns.map((column) => (
                    <TableCell key={column.header} align={column.align ?? 'left'}>
                      {column.render(row)}
                    </TableCell>
                  ))}
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {renderActions(row)}
                  </TableCell>
                </TableRow>
              ))}
              {visible.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length + 1} align="center" sx={{ py: 4 }}>
                    {ru.admin.common.empty}
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={filtered.length}
          page={safePage}
          onPageChange={(_, next) => setPage(next)}
          rowsPerPage={perPage}
          onRowsPerPageChange={(e) => {
            setPerPage(Number(e.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={[10, 25, 50]}
          labelRowsPerPage={ru.admin.common.rowsPerPage}
          labelDisplayedRows={({ from, to, count }) => ru.admin.common.displayed(from, to, count)}
        />
      </div>
      {limit !== undefined && rows.length >= limit ? <p className={styles.note}>{ru.admin.common.limit(limit)}</p> : null}
    </div>
  );
}

/** Миниатюра обложки или иконка-заглушка */
export function Thumb({ url, icon, round = false }: { url: string; icon: string; round?: boolean }) {
  return (
    <span className={styles.thumb} style={round ? { borderRadius: '50%' } : undefined} aria-hidden="true">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" />
      ) : (
        icon
      )}
    </span>
  );
}
