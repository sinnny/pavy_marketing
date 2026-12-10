import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { resolveConfig } from 'vite';

const NAMES = ['VITE_ADMIN_SIGNUP_URL', 'VITE_ADMIN_API_BASE_URL'];
const NOT_PUBLIC = [
  '/signup',
  'http://admin.example/signup',
  'https://user:pass@admin.example/signup',
  'https://localhost./signup',
  'https://app.localhost/signup',
  'https://127.0.0.2/signup',
  'https://[::1]/signup',
  'https://[::ffff:127.0.0.1]/signup',
  'https://0.0.0.0/signup',
];

test('production builds require public signup and API destinations and local rehearsals can use the admin on localhost', async () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const envDir = await mkdtemp(join(tmpdir(), 'pavy-signup-'));
  const resolve = (command, mode) => resolveConfig({ root, envDir, mode }, command);
  const original = Object.fromEntries(NAMES.map((name) => [name, process.env[name]]));
  try {
    for (const name of NAMES) delete process.env[name];
    await assert.rejects(resolve('build', 'production'), /VITE_ADMIN_SIGNUP_URL/);
    for (const value of NOT_PUBLIC) {
      process.env.VITE_ADMIN_SIGNUP_URL = value;
      await assert.rejects(resolve('build', 'production'), /VITE_ADMIN_SIGNUP_URL/, value);
    }

    process.env.VITE_ADMIN_SIGNUP_URL = 'https://admin.example/admin/signup';
    await assert.rejects(resolve('build', 'production'), /VITE_ADMIN_API_BASE_URL/);
    for (const value of NOT_PUBLIC) {
      process.env.VITE_ADMIN_API_BASE_URL = value;
      await assert.rejects(resolve('build', 'production'), /VITE_ADMIN_API_BASE_URL/, value);
    }
    for (const name of NAMES) delete process.env[name];

    const release = 'https://admin.example/admin/signup';
    const api = 'https://admin.example/admin/v1';
    await writeFile(
      join(envDir, '.env.production.local'),
      `VITE_ADMIN_SIGNUP_URL=${release}\nVITE_ADMIN_API_BASE_URL=${api}\n`,
    );
    const built = await resolve('build', 'production');
    assert.equal(built.env.VITE_ADMIN_SIGNUP_URL, release);
    assert.equal(built.env.VITE_ADMIN_API_BASE_URL, api);

    const local = 'http://localhost:3000/admin/signup';
    process.env.VITE_ADMIN_SIGNUP_URL = local;
    await assert.rejects(resolve('build', 'production'), /VITE_ADMIN_SIGNUP_URL/);
    delete process.env.VITE_ADMIN_SIGNUP_URL;
    process.env.VITE_ADMIN_API_BASE_URL = 'http://localhost:9090/admin/v1';
    await assert.rejects(resolve('build', 'production'), /VITE_ADMIN_API_BASE_URL/);

    process.env.VITE_ADMIN_SIGNUP_URL = local;
    assert.equal((await resolve('serve', 'development')).env.VITE_ADMIN_SIGNUP_URL, local);
    assert.equal((await resolve('build', 'development')).env.VITE_ADMIN_SIGNUP_URL, local);
  } finally {
    for (const name of NAMES) {
      if (original[name] === undefined) delete process.env[name];
      else process.env[name] = original[name];
    }
    await rm(envDir, { recursive: true, force: true });
  }
});
