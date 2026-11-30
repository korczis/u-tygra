// Firestore and Storage security rules against the emulators (no credentials: a demo- project).
// Run: npm run test:rules  (firebase emulators:exec --only firestore,storage ... node --test)
import { after, before, beforeEach, describe, test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes } from 'firebase/storage';

const PROJECT = 'demo-u-tygra';
const STAFF = 'staff-uid';
const STRANGER = 'any-google-account';
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT,
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  });
});

after(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'admins', STAFF), { note: 'test staff' });
    await setDoc(doc(db, 'events', 'e1'), { title: 'Akce', date: '2026-12-31' });
    await setDoc(doc(db, 'settings', 'announcement'), { text: 'Dnes zavřeno' });
    await setDoc(doc(db, 'settings', 'private'), { note: 'staff only' });
  });
});

const anon = () => env.unauthenticatedContext();
const stranger = () => env.authenticatedContext(STRANGER);
const staff = () => env.authenticatedContext(STAFF);

describe('firestore', () => {
  test('anyone reads events, photos and the food menu', async () => {
    const db = anon().firestore();
    await assertSucceeds(getDoc(doc(db, 'events', 'e1')));
    await assertSucceeds(getDoc(doc(db, 'photos', 'p1')));
    await assertSucceeds(getDoc(doc(db, 'food', 'f1')));
  });

  test('a visitor writes nothing', async () => {
    await assertFails(setDoc(doc(anon().firestore(), 'events', 'e2'), { title: 'x' }));
  });

  test('signing in with any Google account grants no write', async () => {
    const db = stranger().firestore();
    await assertFails(setDoc(doc(db, 'events', 'e2'), { title: 'x' }));
    await assertFails(setDoc(doc(db, 'photos', 'p1'), { url: 'x' }));
    await assertFails(setDoc(doc(db, 'settings', 'announcement'), { text: 'x' }));
  });

  test('staff write events, photos, food and settings', async () => {
    const db = staff().firestore();
    await assertSucceeds(setDoc(doc(db, 'events', 'e2'), { title: 'Koncert' }));
    await assertSucceeds(setDoc(doc(db, 'photos', 'p1'), { url: 'x' }));
    await assertSucceeds(setDoc(doc(db, 'food', 'f1'), { name: 'Utopenec' }));
    await assertSucceeds(setDoc(doc(db, 'settings', 'announcement'), { text: 'Otevřeno' }));
  });

  test('the announcement is public, other settings are not', async () => {
    const db = anon().firestore();
    await assertSucceeds(getDoc(doc(db, 'settings', 'announcement')));
    await assertFails(getDoc(doc(db, 'settings', 'private')));
    await assertFails(getDoc(doc(stranger().firestore(), 'settings', 'private')));
    await assertSucceeds(getDoc(doc(staff().firestore(), 'settings', 'private')));
  });

  test('nobody grants staff from a client, and only you read your own entry', async () => {
    await assertFails(setDoc(doc(stranger().firestore(), 'admins', STRANGER), { x: 1 }));
    await assertFails(setDoc(doc(staff().firestore(), 'admins', STRANGER), { x: 1 }));
    await assertSucceeds(getDoc(doc(staff().firestore(), 'admins', STAFF)));
    await assertFails(getDoc(doc(stranger().firestore(), 'admins', STAFF)));
  });
});

describe('storage', () => {
  const image = { contentType: 'image/png' };

  test('staff upload event images and photos', async () => {
    const st = staff().storage();
    await assertSucceeds(uploadBytes(ref(st, 'events/e1/poster.png'), PNG, image));
    await assertSucceeds(uploadBytes(ref(st, 'photos/bar.png'), PNG, image));
  });

  test('a signed-in stranger uploads nothing', async () => {
    const st = stranger().storage();
    await assertFails(uploadBytes(ref(st, 'events/e1/poster.png'), PNG, image));
    await assertFails(uploadBytes(ref(st, 'photos/bar.png'), PNG, image));
  });

  test('staff upload only images', async () => {
    const st = staff().storage();
    const text = { contentType: 'text/html' };
    await assertFails(uploadBytes(ref(st, 'events/e1/page.html'), PNG, text));
  });
});
