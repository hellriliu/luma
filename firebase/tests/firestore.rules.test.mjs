/**
 * Тесты Security Rules Firestore (ТЗ: ролевая модель, запрет чтения чужих данных, 152-ФЗ).
 * Запуск (из папки firebase, нужны Java и эмуляторы):
 *   firebase emulators:exec --only firestore,storage --project demo-luma "npm --prefix tests test"
 */
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

const { Timestamp, FieldValue } = firebase.firestore;
const now = () => Timestamp.now();

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-luma-firestore',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  });
});

after(async () => {
  await env.cleanup();
});

// ---------- данные ----------
const userDoc = (uid, over = {}) => ({
  uid,
  email: `${uid}@example.com`,
  displayName: uid,
  role: 'user',
  isBlocked: false,
  createdAt: now(),
  consentAt: now(),
  favoriteGenre: null,
  ...over,
});

const listenData = (userId, over = {}) => ({
  userId,
  trackId: 't1',
  startedAt: Timestamp.fromMillis(1_700_000_000_000),
  listenedSec: 30,
  completionPercent: 50,
  isRepeat: false,
  skipped: false,
  ...over,
});

const playlistData = (ownerId, over = {}) => ({
  ownerId,
  name: 'Мой плейлист',
  trackIds: [],
  isSystem: false,
  createdAt: now(),
  updatedAt: now(),
  ...over,
});

const dbAs = (uid) => env.authenticatedContext(uid, { email: `${uid}@example.com` }).firestore();
const anon = () => env.unauthenticatedContext().firestore();

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc('users/alice').set(userDoc('alice'));
    await db.doc('users/bob').set(userDoc('bob'));
    await db.doc('users/admin').set(userDoc('admin', { role: 'admin' }));
    await db.doc('users/blocked').set(userDoc('blocked', { isBlocked: true }));
    await db.doc('tracks/t1').set({ title: 'Трек', artistId: 'a1', playsCount: 0 });
    await db.doc('artists/a1').set({ name: 'Исполнитель' });
    await db.doc('albums/al1').set({ title: 'Альбом' });
    await db.doc('playlists/fav_alice').set(playlistData('alice', { name: 'Любимые треки', isSystem: true }));
    await db.doc('playlists/pl_alice').set(playlistData('alice'));
    await db.doc('playlists/pl_bob').set(playlistData('bob'));
    await db.doc('listens/l_alice').set(listenData('alice'));
    await db.doc('listens/l_bob').set(listenData('bob'));
    await db.doc('recommendations/alice').set({ userId: 'alice', trackIds: ['t1'], generatedAt: now() });
  });
});

// ---------- users ----------
describe('users', () => {
  const carol = () => dbAs('carol');
  const newProfile = (over = {}) => {
    const { profile, clusterId, ...rest } = userDoc('carol', over);
    return rest;
  };

  it('регистрация: создать свой профиль с ролью user', async () => {
    await assertSucceeds(carol().doc('users/carol').set(newProfile()));
  });
  it('регистрация: нельзя назначить себе роль admin', async () => {
    await assertFails(carol().doc('users/carol').set(newProfile({ role: 'admin' })));
  });
  it('регистрация: нельзя создать профиль уже заблокированным/разблокированным иначе', async () => {
    await assertFails(carol().doc('users/carol').set(newProfile({ isBlocked: true })));
  });
  it('регистрация: без согласия на обработку ПДн (consentAt) отказ', async () => {
    const { consentAt, ...withoutConsent } = newProfile();
    await assertFails(carol().doc('users/carol').set(withoutConsent));
  });
  it('регистрация: лишние поля (clusterId) запрещены', async () => {
    await assertFails(carol().doc('users/carol').set({ ...newProfile(), clusterId: 1 }));
  });
  it('регистрация: email должен совпадать с токеном', async () => {
    await assertFails(carol().doc('users/carol').set(newProfile({ email: 'other@example.com' })));
  });
  it('регистрация: нельзя создать профиль за другого пользователя', async () => {
    await assertFails(carol().doc('users/dave').set({ ...newProfile(), uid: 'dave' }));
  });
  it('чтение: свой профиль можно, чужой нельзя', async () => {
    await assertSucceeds(dbAs('alice').doc('users/alice').get());
    await assertFails(dbAs('alice').doc('users/bob').get());
  });
  it('чтение: админ читает чужие профили, аноним — нет', async () => {
    await assertSucceeds(dbAs('admin').doc('users/bob').get());
    await assertFails(anon().doc('users/alice').get());
  });
  it('чтение: заблокированный всё ещё читает свой профиль (чтобы приложение его разлогинило)', async () => {
    await assertSucceeds(dbAs('blocked').doc('users/blocked').get());
  });
  it('обновление: пользователь меняет имя и любимый жанр', async () => {
    await assertSucceeds(dbAs('alice').doc('users/alice').update({ displayName: 'Алиса', favoriteGenre: 'pop' }));
  });
  it('обновление: пользователь не может менять роль, блокировку, профиль и кластер', async () => {
    // isBlocked: true — реальное изменение значения (запись того же false ничего бы не меняла)
    for (const patch of [{ role: 'admin' }, { isBlocked: true }, { clusterId: 3 }, { profile: { genres: {} } }]) {
      await assertFails(dbAs('alice').doc('users/alice').update(patch));
    }
  });
  it('обновление: админ меняет роль и блокировку другого пользователя', async () => {
    await assertSucceeds(dbAs('admin').doc('users/bob').update({ role: 'admin' }));
    await assertSucceeds(dbAs('admin').doc('users/bob').update({ isBlocked: true }));
  });
  it('обновление: админ не может менять собственную роль и чужое имя', async () => {
    await assertFails(dbAs('admin').doc('users/admin').update({ role: 'user' }));
    await assertFails(dbAs('admin').doc('users/bob').update({ displayName: 'Взлом' }));
  });
  it('обновление: заблокированный не может менять профиль', async () => {
    await assertFails(dbAs('blocked').doc('users/blocked').update({ displayName: 'x' }));
  });
});

// ---------- каталог ----------
describe('каталог (tracks, artists, albums)', () => {
  it('авторизованный читает', async () => {
    for (const path of ['tracks/t1', 'artists/a1', 'albums/al1']) {
      await assertSucceeds(dbAs('alice').doc(path).get());
    }
  });
  it('аноним и заблокированный не читают', async () => {
    await assertFails(anon().doc('tracks/t1').get());
    await assertFails(dbAs('blocked').doc('tracks/t1').get());
  });
  it('обычный пользователь не пишет и не удаляет', async () => {
    await assertFails(dbAs('alice').doc('tracks/t2').set({ title: 'Новый' }));
    await assertFails(dbAs('alice').doc('tracks/t1').update({ playsCount: 999 }));
    await assertFails(dbAs('alice').doc('artists/a1').delete());
  });
  it('админ пишет и удаляет', async () => {
    await assertSucceeds(dbAs('admin').doc('tracks/t2').set({ title: 'Новый' }));
    await assertSucceeds(dbAs('admin').doc('artists/a1').delete());
  });
});

// ---------- playlists ----------
describe('playlists', () => {
  it('чтение: только свои', async () => {
    await assertSucceeds(dbAs('alice').doc('playlists/pl_alice').get());
    await assertFails(dbAs('alice').doc('playlists/pl_bob').get());
  });
  it('создание обычного плейлиста', async () => {
    await assertSucceeds(dbAs('alice').doc('playlists/new1').set(playlistData('alice')));
  });
  it('создание: чужой ownerId, лишнее поле, пустое имя запрещены', async () => {
    await assertFails(dbAs('alice').doc('playlists/new1').set(playlistData('bob')));
    await assertFails(dbAs('alice').doc('playlists/new1').set({ ...playlistData('alice'), extra: 1 }));
    await assertFails(dbAs('alice').doc('playlists/new1').set(playlistData('alice', { name: '' })));
  });
  it('создание: больше 1000 треков запрещено', async () => {
    const many = Array.from({ length: 1001 }, (_, i) => `t${i}`);
    await assertFails(dbAs('alice').doc('playlists/new1').set(playlistData('alice', { trackIds: many })));
  });
  it('создание избранного: только с id fav_{uid} и именем «Любимые треки»', async () => {
    const fav = playlistData('bob', { name: 'Любимые треки', isSystem: true });
    await assertSucceeds(dbAs('bob').doc('playlists/fav_bob').set(fav));
    await assertFails(dbAs('bob').doc('playlists/other').set(fav));
    await assertFails(dbAs('bob').doc('playlists/fav_bob').set({ ...fav, name: 'Свой' }));
    await assertFails(dbAs('alice').doc('playlists/fav_bob').set(fav));
  });
  it('переименование и добавление трека в свой плейлист', async () => {
    await assertSucceeds(dbAs('alice').doc('playlists/pl_alice').update({ name: 'Новое имя', updatedAt: FieldValue.serverTimestamp() }));
    await assertSucceeds(
      dbAs('alice').doc('playlists/pl_alice').update({ trackIds: FieldValue.arrayUnion('t1'), updatedAt: FieldValue.serverTimestamp() }),
    );
  });
  it('нельзя менять владельца, признак системного, чужой плейлист', async () => {
    await assertFails(dbAs('alice').doc('playlists/pl_alice').update({ ownerId: 'bob' }));
    await assertFails(dbAs('alice').doc('playlists/pl_alice').update({ isSystem: true }));
    await assertFails(dbAs('alice').doc('playlists/pl_bob').update({ name: 'Взлом' }));
  });
  it('системный плейлист: нельзя переименовать и удалить, треки добавлять можно', async () => {
    await assertFails(dbAs('alice').doc('playlists/fav_alice').update({ name: 'Другое' }));
    await assertFails(dbAs('alice').doc('playlists/fav_alice').delete());
    await assertSucceeds(dbAs('alice').doc('playlists/fav_alice').update({ trackIds: FieldValue.arrayUnion('t1') }));
  });
  it('удаление: свой можно, чужой нельзя', async () => {
    await assertSucceeds(dbAs('alice').doc('playlists/pl_alice').delete());
    await assertFails(dbAs('alice').doc('playlists/pl_bob').delete());
  });
  it('заблокированный не читает и не пишет', async () => {
    await assertFails(dbAs('blocked').doc('playlists/new1').set(playlistData('blocked')));
  });
});

// ---------- listens ----------
describe('listens (аналитика)', () => {
  it('создание корректной записи о прослушивании', async () => {
    await assertSucceeds(dbAs('alice').doc('listens/new1').set(listenData('alice')));
  });
  it('нельзя писать прослушивания от имени другого пользователя', async () => {
    await assertFails(dbAs('alice').doc('listens/new1').set(listenData('bob')));
  });
  it('валидация полей: процент, длительность, лишние и пропущенные поля', async () => {
    await assertFails(dbAs('alice').doc('listens/n1').set(listenData('alice', { completionPercent: 101 })));
    await assertFails(dbAs('alice').doc('listens/n2').set(listenData('alice', { completionPercent: -1 })));
    await assertFails(dbAs('alice').doc('listens/n3').set(listenData('alice', { listenedSec: -5 })));
    await assertFails(dbAs('alice').doc('listens/n4').set({ ...listenData('alice'), extra: true }));
    const { skipped, ...noSkipped } = listenData('alice');
    await assertFails(dbAs('alice').doc('listens/n5').set(noSkipped));
  });
  it('идемпотентность: повторная отправка того же события из офлайн-очереди проходит', async () => {
    await assertSucceeds(dbAs('alice').doc('listens/l_alice').set(listenData('alice')));
  });
  it('повторная отправка с изменёнными данными отклоняется', async () => {
    await assertFails(dbAs('alice').doc('listens/l_alice').set(listenData('alice', { listenedSec: 99 })));
  });
  it('удалять прослушивания клиентам нельзя', async () => {
    await assertFails(dbAs('alice').doc('listens/l_alice').delete());
  });
  it('чтение: только свои (запрос с фильтром по userId)', async () => {
    await assertSucceeds(dbAs('alice').collection('listens').where('userId', '==', 'alice').get());
    await assertFails(dbAs('alice').collection('listens').where('userId', '==', 'bob').get());
    await assertFails(dbAs('alice').collection('listens').get());
    await assertFails(dbAs('alice').doc('listens/l_bob').get());
  });
  it('заблокированный не пишет прослушивания', async () => {
    await assertFails(dbAs('blocked').doc('listens/new1').set(listenData('blocked')));
  });
});

// ---------- recommendations, errors, прочее ----------
describe('recommendations', () => {
  it('читать можно только свои, писать клиентам нельзя', async () => {
    await assertSucceeds(dbAs('alice').doc('recommendations/alice').get());
    await assertFails(dbAs('alice').doc('recommendations/bob').get());
    await assertFails(dbAs('alice').doc('recommendations/alice').set({ userId: 'alice', trackIds: [], generatedAt: now() }));
  });
});

describe('errors (мониторинг)', () => {
  const error = (userId, over = {}) => ({ userId, message: 'Ошибка', route: '/stats', createdAt: FieldValue.serverTimestamp(), ...over });

  it('пользователь пишет только от своего имени', async () => {
    await assertSucceeds(dbAs('alice').collection('errors').add(error('alice')));
    await assertFails(dbAs('alice').collection('errors').add(error('bob')));
  });
  it('валидация: длинное сообщение и лишние поля запрещены', async () => {
    await assertFails(dbAs('alice').collection('errors').add(error('alice', { message: 'x'.repeat(501) })));
    await assertFails(dbAs('alice').collection('errors').add({ ...error('alice'), extra: 1 }));
  });
  it('читает только админ; менять и удалять нельзя никому', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('errors/e1').set({ userId: 'alice', message: 'm', route: '/', createdAt: now() });
    });
    await assertFails(dbAs('alice').doc('errors/e1').get());
    await assertSucceeds(dbAs('admin').doc('errors/e1').get());
    await assertFails(dbAs('admin').doc('errors/e1').update({ message: 'x' }));
    await assertFails(dbAs('admin').doc('errors/e1').delete());
  });
});

describe('прочее', () => {
  it('неописанные коллекции закрыты для всех, включая админа', async () => {
    await assertFails(dbAs('alice').doc('secret/x').get());
    await assertFails(dbAs('admin').doc('secret/x').set({ a: 1 }));
  });
});
