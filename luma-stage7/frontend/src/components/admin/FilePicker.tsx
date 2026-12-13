import Button from '@mui/material/Button';
import styles from './Admin.module.scss';

interface Props {
  label: string;
  accept: string;
  file: File | null;
  disabled?: boolean;
  onSelect: (file: File) => void;
}

/** Кнопка выбора файла с отображением его имени */
export function FilePicker({ label, accept, file, disabled, onSelect }: Props) {
  return (
    <div className={styles.fileRow}>
      <Button component="label" variant="outlined" size="small" disabled={disabled}>
        {label}
        <input
          type="file"
          accept={accept}
          hidden
          onChange={(event) => {
            const selected = event.target.files?.[0];
            if (selected) onSelect(selected);
            event.target.value = ''; // позволяет выбрать тот же файл повторно
          }}
        />
      </Button>
      {file ? <span className={styles.fileName}>{file.name}</span> : null}
    </div>
  );
}
