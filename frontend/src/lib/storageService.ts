import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { getFirebase } from './firebase';
import { isStorageUrl } from './adminHelpers';

/** Загрузка файла в Firebase Storage с прогрессом (0..1); возвращает ссылку для воспроизведения */
export async function uploadFile(
  path: string,
  file: File,
  contentType: string,
  onProgress?: (fraction: number) => void,
): Promise<string> {
  const storageRef = ref(getFirebase().storage, path);
  const task = uploadBytesResumable(storageRef, file, { contentType });
  await new Promise<void>((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => onProgress?.(snapshot.totalBytes > 0 ? snapshot.bytesTransferred / snapshot.totalBytes : 0),
      reject,
      () => resolve(),
    );
  });
  return getDownloadURL(task.snapshot.ref);
}

/** Удаляет файл по ссылке. Чужие ссылки и ошибки игнорируются (файл мог быть удалён раньше). */
export async function deleteStorageFile(url: string): Promise<void> {
  if (!url || !isStorageUrl(url)) return;
  try {
    await deleteObject(ref(getFirebase().storage, url));
  } catch {
    // не критично: запись в базе важнее
  }
}
