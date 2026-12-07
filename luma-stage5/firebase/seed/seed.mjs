/**
 * Служебный скрипт (Admin SDK, обходит Security Rules).
 *   node seed.mjs data              — тестовые исполнители, альбомы и треки (аудио-тоны в Storage)
 *   node seed.mjs data --no-audio   — то же без Storage: звук синтезируется в браузере (для проверки)
 *   node seed.mjs listens <email>   — тестовая история прослушиваний пользователя (для страницы «История»)
 *   node seed.mjs admin <email>     — назначить пользователя администратором
 *
 * Эмулятор: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
 *           FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199 FIREBASE_PROJECT_ID=demo-luma
 * Боевой проект: GOOGLE_APPLICATION_CREDENTIALS=<ключ сервисного аккаунта> (ключ не коммитить!),
 *           FIREBASE_PROJECT_ID, FIREBASE_STORAGE_BUCKET
 */
import { randomUUID } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

const projectId = process.env.FIREBASE_PROJECT_ID;
const bucketName = process.env.FIREBASE_STORAGE_BUCKET ?? (projectId ? `${projectId}.firebasestorage.app` : undefined);
const noAudio = process.argv.includes('--no-audio');
if (!projectId) {
  console.error('Укажите FIREBASE_PROJECT_ID');
  process.exit(1);
}

initializeApp({ projectId, storageBucket: bucketName });
const db = getFirestore();

// ---------- поисковые ключи (копия src/lib/searchKeywords.ts — держать в синхроне) ----------
const KEYWORD_MIN = 2;
const KEYWORD_MAX = 20;
const tokenize = (text) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 0);
function buildKeywords(fields) {
  const result = new Set();
  for (const word of fields.flatMap(tokenize)) {
    const clipped = word.slice(0, KEYWORD_MAX);
    for (let i = KEYWORD_MIN; i <= clipped.length; i += 1) result.add(clipped.slice(0, i));
  }
  return [...result];
}

const GENRE_LABELS = { ambient: 'Эмбиент', pop: 'Поп', rock: 'Рок', electronic: 'Электроника', jazz: 'Джаз' };

// ---------- синтез WAV (8 бит, моно) ----------
function makeToneWav(frequencies, seconds) {
  const rate = 8000;
  const samples = seconds * rate;
  const buffer = Buffer.alloc(44 + samples);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate, 28);
  buffer.writeUInt16LE(1, 32);
  buffer.writeUInt16LE(8, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples, 40);
  const fade = rate * 0.05;
  for (let i = 0; i < samples; i += 1) {
    const t = i / rate;
    let sum = 0;
    for (const f of frequencies) sum += Math.sin(2 * Math.PI * f * t);
    const env = Math.min(1, i / fade, (samples - i) / fade);
    buffer.writeUInt8(Math.round(128 + (sum / frequencies.length) * env * 40), 44 + i);
  }
  return buffer;
}

async function uploadAudio(trackId, wav) {
  const bucket = getStorage().bucket(bucketName);
  const path = `audio/${trackId}/${trackId}.wav`;
  const token = randomUUID();
  await bucket.file(path).save(wav, {
    metadata: { contentType: 'audio/wav', metadata: { firebaseStorageDownloadTokens: token } },
  });
  const emulator = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
  const host = emulator ? `http://${emulator}` : 'https://firebasestorage.googleapis.com';
  return `${host}/v0/b/${bucketName}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}

// ---------- данные ----------
const ARTISTS = [
  { id: 'artist-luna', name: 'Luna Drift', bio: 'Проект об ambient-звучании и медленных синтезаторах.' },
  { id: 'artist-nova', name: 'Nova Pulse', bio: 'Танцевальный поп с яркими мелодиями.' },
  { id: 'artist-iron', name: 'Iron Echo', bio: 'Гитарный рок с тяжёлым ритмом.' },
];

const ALBUMS = [
  { id: 'album-night', title: 'Ночной эфир', artistId: 'artist-luna', year: 2022 },
  { id: 'album-sky', title: 'Над облаками', artistId: 'artist-luna', year: 2024 },
  { id: 'album-neon', title: 'Неоновый город', artistId: 'artist-nova', year: 2023 },
  { id: 'album-steel', title: 'Стальное эхо', artistId: 'artist-iron', year: 2021 },
];

// genre, bpm, energy, danceability, acousticness
const TRACKS = [
  ['Тихая вода', 'album-night', 'ambient', 70, 0.2, 0.25, 0.85, [261.63, 329.63], 24],
  ['Лунный свет', 'album-night', 'ambient', 64, 0.15, 0.2, 0.9, [293.66, 369.99], 28],
  ['Дымка', 'album-night', 'ambient', 72, 0.25, 0.3, 0.8, [246.94, 311.13], 26],
  ['Выше облаков', 'album-sky', 'ambient', 80, 0.3, 0.35, 0.7, [329.63, 392], 30],
  ['Рассвет', 'album-sky', 'electronic', 100, 0.5, 0.55, 0.4, [349.23, 440], 24],
  ['Огни улиц', 'album-neon', 'pop', 118, 0.8, 0.85, 0.15, [392, 493.88], 22],
  ['Ночной драйв', 'album-neon', 'pop', 124, 0.85, 0.9, 0.1, [415.3, 523.25], 26],
  ['Танцуй со мной', 'album-neon', 'pop', 120, 0.78, 0.92, 0.12, [440, 554.37], 28],
  ['Электрический свет', 'album-neon', 'electronic', 128, 0.9, 0.88, 0.05, [466.16, 587.33], 24],
  ['Сталь и дождь', 'album-steel', 'rock', 140, 0.92, 0.5, 0.1, [196, 246.94], 26],
  ['Громче эха', 'album-steel', 'rock', 150, 0.95, 0.45, 0.08, [220, 277.18], 30],
  ['Последний рубеж', 'album-steel', 'rock', 135, 0.88, 0.48, 0.12, [174.61, 220], 28],
];

async function seedData() {
  const artistById = Object.fromEntries(ARTISTS.map((a) => [a.id, a]));
  const albumById = Object.fromEntries(ALBUMS.map((a) => [a.id, a]));

  for (const artist of ARTISTS) {
    await db.doc(`artists/${artist.id}`).set({
      name: artist.name,
      bio: artist.bio,
      imageUrl: '',
      searchKeywords: buildKeywords([artist.name]),
    });
  }
  for (const album of ALBUMS) {
    const artist = artistById[album.artistId];
    await db.doc(`albums/${album.id}`).set({
      title: album.title,
      artistId: album.artistId,
      year: album.year,
      coverUrl: '',
      // в ключи альбома входит имя исполнителя — поиск «Luna» найдёт его альбомы
      searchKeywords: buildKeywords([album.title, artist.name]),
    });
  }
  let n = 0;
  for (const [title, albumId, genre, bpm, energy, danceability, acousticness, freqs, seconds] of TRACKS) {
    n += 1;
    const id = `track-${String(n).padStart(2, '0')}`;
    const album = albumById[albumId];
    const artist = artistById[album.artistId];
    // --no-audio: файл не загружается, плеер синтезирует тон по адресу demo:частоты:секунды
    const audioUrl = noAudio ? `demo:${freqs.join(',')}:${seconds}` : await uploadAudio(id, makeToneWav(freqs, seconds));
    await db.doc(`tracks/${id}`).set({
      title,
      artistId: artist.id,
      artistName: artist.name,
      albumId,
      albumTitle: album.title,
      genre,
      durationSec: seconds,
      audioUrl,
      coverUrl: '',
      bpm,
      energy,
      danceability,
      acousticness,
      clusterId: null,
      playsCount: 0,
      searchKeywords: buildKeywords([title, artist.name, album.title, genre, GENRE_LABELS[genre] ?? genre]),
      createdAt: FieldValue.serverTimestamp(),
    });
    console.log(`  трек ${id}: ${title}`);
  }
  console.log(`Готово: ${ARTISTS.length} исполнителя, ${ALBUMS.length} альбома, ${TRACKS.length} треков.`);
}

async function makeAdmin(email) {
  if (!email) {
    console.error('Использование: node seed.mjs admin <email>');
    process.exit(1);
  }
  const user = await getAuth().getUserByEmail(email);
  await db.doc(`users/${user.uid}`).set({ role: 'admin' }, { merge: true });
  console.log(`Пользователь ${email} (${user.uid}) теперь администратор. Перезайдите в приложение.`);
}

async function seedListens(email) {
  if (!email) {
    console.error('Использование: node seed.mjs listens <email>');
    process.exit(1);
  }
  const user = await getAuth().getUserByEmail(email);
  const tracks = (await db.collection('tracks').get()).docs;
  if (tracks.length === 0) {
    console.error('Каталог пуст: сначала выполните node seed.mjs data');
    process.exit(1);
  }
  const now = Date.now();
  for (let i = 0; i < 24; i += 1) {
    const track = tracks[(i * 5 + 3) % tracks.length];
    const duration = track.data().durationSec;
    const skipped = i % 6 === 0;
    const listenedSec = skipped ? 6 + (i % 10) : Math.round(duration * (0.6 + ((i * 7) % 40) / 100));
    const completion = Math.min(100, Math.round((listenedSec / duration) * 100));
    await db.collection('listens').doc(randomUUID()).set({
      userId: user.uid,
      trackId: track.id,
      startedAt: Timestamp.fromMillis(now - i * 3 * 3600 * 1000 - (i % 5) * 60000),
      listenedSec,
      completionPercent: skipped ? Math.min(completion, 29) : completion,
      isRepeat: i % 7 === 0 && i > 0,
      skipped,
    });
  }
  console.log(`Создано 24 тестовых прослушивания для ${email}.`);
}

const [command, arg] = process.argv.slice(2);
if (command === 'data') await seedData();
else if (command === 'listens') await seedListens(arg);
else if (command === 'admin') await makeAdmin(arg);
else {
  console.error('Команды: data [--no-audio] | admin <email> | listens <email>');
  process.exit(1);
}
