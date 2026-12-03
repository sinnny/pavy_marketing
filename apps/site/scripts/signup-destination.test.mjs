import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { resolveConfig } from 'vite';

test('production builds require a public signup destination and local rehearsals can use the admin on localhost', async () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const envDir = await mkdtemp(join(tmpdir(), 'pavy-signup-'));
  const resolve = (command, mode) => resolveConfig({ root, envDir, mode }, command);
  const original = process.env.VITE_ADMIN_SIGNUP_URL;
  try {
    delete process.env.VITE_ADMIN_SIGNUP_URL;
    await assert.rejects(resolve('build', 'production'), /VITE_ADMIN_SIGNUP_URL/);
    for (const value of [
      '/signup',
      'http://admin.example/signup',
      'https://user:pass@admin.example/signup',
      'https://localhost./signup',
      'https://app.localhost/signup',
      'https://127.0.0.2/signup',
      'https://[::1]/signup',
      'https://[::ffff:127.0.0.1]/signup',
      'https://0.0.0.0/signup',
    ]) {
      process.env.VITE_ADMIN_SIGNUP_URL = value;
      await assert.rejects(resolve('build', 'production'), /VITE_ADMIN_SIGNUP_URL/, value);
    }
    delete process.env.VITE_ADMIN_SIGNUP_URL;
    const release = 'https://admin.example/admin/signup';
    await writeFile(join(envDir, '.env.production.local'), 'VITE_ADMIN_SIGNUP_URL=' + release);
    assert.equal((await resolve('build', 'production')).env.VITE_ADMIN_SIGNUP_URL, release);
    const local = 'http://localhost:3000/admin/signup';
    process.env.VITE_ADMIN_SIGNUP_URL = local;
    await assert.rejects(resolve('build', 'production'), /VITE_ADMIN_SIGNUP_URL/);
    assert.equal((await resolve('serve', 'development')).env.VITE_ADMIN_SIGNUP_URL, local);
    assert.equal((await resolve('build', 'development')).env.VITE_ADMIN_SIGNUP_URL, local);
  } finally {
    if (original === undefined) delete process.env.VITE_ADMIN_SIGNUP_URL;
    else process.env.VITE_ADMIN_SIGNUP_URL = original;
    await rm(envDir, { recursive: true, force: true });
  }
});
