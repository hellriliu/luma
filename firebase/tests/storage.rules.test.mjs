/**
 * Тесты Security Rules Storage. Правила проверяют роль через Firestore (firestore.get),
 * поэтому нужны оба эмулятора: firebase emulators:exec --only firestore,storage ...
 */
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';

let env;
const MB = 1024 * 1024;
const bytes = (size) => new Uint8Array(size);
const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

before(async () => {
  // projectId обязан совпадать с проектом эмулятора (--project demo-luma):
  // кросс-сервисный firestore.get из правил Storage читает документы именно из него.
  env = await initializeTestEnvironment({
    projectId: 'demo-luma',
    firestore: { rules: read('firestore.rules') },
    storage: { rules: read('storage.rules') },
  });
  // Уже существующий файл — для проверки чтения
  await env.withSecurityRulesDisabled(async (ctx) => {
    await ctx.storage().ref('audio/t1/existing.mp3').put(bytes(10), { contentType: 'audio/mpeg' });
  });
});

// Роли берутся из Firestore: создаём админа и обычного пользователя в обход правил.
// Делаем это перед каждым тестом, чтобы данные не зависели от порядка запуска тестов.
beforeEach(async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc('users/admin').set({ role: 'admin', isBlocked: false });
    await db.doc('users/alice').set({ role: 'user', isBlocked: false });
    await db.doc('users/blockedAdmin').set({ role: 'admin', isBlocked: true });
  });
});

after(async () => {
  await env.cleanup();
});

const storageAs = (uid) => env.authenticatedContext(uid).storage();

describe('audio/', () => {
  it('админ загружает MP3', async () => {
    await assertSucceeds(storageAs('admin').ref('audio/t2/a.mp3').put(bytes(1000), { contentType: 'audio/mpeg' }));
  });
  it('админ не может загрузить не-MP3', async () => {
    await assertFails(storageAs('admin').ref('audio/t2/a.wav').put(bytes(1000), { contentType: 'audio/wav' }));
  });
  it('файл больше 30 МБ отклоняется', async () => {
    await assertFails(storageAs('admin').ref('audio/t2/big.mp3').put(bytes(31 * MB), { contentType: 'audio/mpeg' }));
  });
  it('обычный пользователь и заблокированный админ не загружают', async () => {
    await assertFails(storageAs('alice').ref('audio/t2/x.mp3').put(bytes(10), { contentType: 'audio/mpeg' }));
    await assertFails(storageAs('blockedAdmin').ref('audio/t2/x.mp3').put(bytes(10), { contentType: 'audio/mpeg' }));
  });
  it('авторизованный читает, аноним нет', async () => {
    await assertSucceeds(storageAs('alice').ref('audio/t1/existing.mp3').getMetadata());
    await assertFails(env.unauthenticatedContext().storage().ref('audio/t1/existing.mp3').getMetadata());
  });
  it('удаляет только админ', async () => {
    await assertFails(storageAs('alice').ref('audio/t1/existing.mp3').delete());
  });
});

describe('covers/', () => {
  it('админ загружает изображение', async () => {
    await assertSucceeds(storageAs('admin').ref('covers/tracks/c.png').put(bytes(1000), { contentType: 'image/png' }));
  });
  it('не изображение и файл больше 5 МБ отклоняются', async () => {
    await assertFails(storageAs('admin').ref('covers/tracks/c.pdf').put(bytes(1000), { contentType: 'application/pdf' }));
    await assertFails(storageAs('admin').ref('covers/tracks/big.png').put(bytes(6 * MB), { contentType: 'image/png' }));
  });
  it('обычный пользователь не загружает', async () => {
    await assertFails(storageAs('alice').ref('covers/tracks/c2.png').put(bytes(10), { contentType: 'image/png' }));
  });
});

describe('прочие пути', () => {
  it('любые другие пути закрыты, даже для админа', async () => {
    await assertFails(storageAs('admin').ref('other/file.mp3').put(bytes(10), { contentType: 'audio/mpeg' }));
  });
});
