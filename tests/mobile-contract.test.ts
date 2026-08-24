import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('mobile navigation and safe-area contracts remain present', async () => {
  const source = await readFile(new URL('../src/components/HomeMemory.tsx', import.meta.url), 'utf8');
  assert.match(source, /fixed inset-x-0 bottom-0/);
  assert.match(source, /safe-area-inset-bottom/);
  assert.doesNotMatch(source, /md:static/);
  assert.match(source, /grid-cols-4/);
  assert.match(source, /min-h-14/);
});

test('forms use a mobile bottom sheet with bounded viewport height', async () => {
  const source = await readFile(new URL('../src/components/MemoryForms.tsx', import.meta.url), 'utf8');
  assert.match(source, /items-end/);
  assert.match(source, /100dvh/);
  assert.match(source, /rounded-t-3xl/);
});

test('PWA shell avoids caching remote user data', async () => {
  const worker = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.match(worker, /url\.origin !== self\.location\.origin/);
  assert.match(worker, /request\.method !== "GET"/);
  assert.match(worker, /request\.mode === "navigate"/);
  assert.doesNotMatch(worker, /supabase\.co/);
});
