import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
function loader(overrides = {}) {
  const cache = new Map();
  function load(file) {
    file = path.resolve(root, file);
    if (cache.has(file)) return cache.get(file).exports;
    const loadedModule = { exports: {} };
    cache.set(file, loadedModule);
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    const localRequire = name => {
      if (Object.hasOwn(overrides, name)) return overrides[name];
      if (name === 'server-only') return {};
      if (name.startsWith('@/') || name.startsWith('.')) {
        const base = name.startsWith('@/') ? path.join(root, name.slice(2)) : path.resolve(path.dirname(file), name);
        return load([base, `${base}.ts`, `${base}.tsx`].find(p => fs.existsSync(p) && fs.statSync(p).isFile()));
      }
      return require(name);
    };
    new Function('require', 'module', 'exports', code)(localRequire, loadedModule, loadedModule.exports);
    return loadedModule.exports;
  }
  return load;
}
const request = body => ({ url: 'http://localhost:3000/api/auth/login', headers: new Headers({ origin: 'http://localhost:3000' }), json: async () => body });
const credentials = { email: ' Customer@Example.invalid ', password: ' fixture with spaces ' };
function loginHarness({ error = null, user = { id: 'fixture-user' }, role = 'customer', throws = false } = {}) {
  const calls = [];
  const client = {
    auth: { async signInWithPassword(value) {
      calls.push(value);
      if (throws) throw error;
      return { data: { user }, error };
    } },
    from(table) {
      assert.equal(table, 'profiles');
      assert.equal(error, null, 'profile lookup must follow successful authentication');
      return { select: () => ({ eq: (_column, id) => {
        assert.equal(id, user.id);
        return { maybeSingle: async () => ({ data: { role }, error: null }) };
      } }) };
    },
  };
  const load = loader({ '@/lib/supabase/server': { createSupabaseServerClient: async () => client } });
  return { post: load('app/api/auth/login/route.ts').POST, calls };
}
async function captureLogs(fn) {
  const original = console.error, logs = [];
  console.error = (...args) => logs.push(args);
  try { return { result: await fn(), logs }; }
  finally { console.error = original; }
}

for (const [error, status, message] of [
  [{ code: 'invalid_credentials', status: 400, message: 'Invalid login credentials' }, 401, 'Invalid email address or password.'],
  [{ status: 401, message: 'Invalid API key' }, 503, 'Sign-in is temporarily unavailable.'],
  [{ code: 'unexpected_failure', status: 500, message: 'Database error querying schema' }, 503, 'Sign-in is temporarily unavailable.'],
  [{ code: 'email_not_confirmed', status: 400 }, 403, 'Confirm your email address before signing in.'],
  [{ code: 'over_request_rate_limit', status: 429 }, 429, 'Too many sign-in attempts. Wait a moment and try again.'],
  [{ code: 'user_banned', status: 403 }, 401, 'Invalid email address or password.'],
  [{ code: 'provider_disabled', status: 400 }, 503, 'Sign-in is temporarily unavailable.'],
]) {
  test(`login classifies ${error.code ?? 'invalid API key'} without exposing provider details`, async () => {
    const { post } = loginHarness({ error, user: null });
    const { result, logs } = await captureLogs(() => post(request(credentials)));
    assert.equal(result.status, status);
    assert.deepEqual(await result.json(), { ok: false, error: message });
    assert.match(result.headers.get('cache-control'), /private.*no-store/);
    assert.equal(result.headers.get('set-cookie'), null);
    const diagnostic = JSON.parse(logs[0][1]);
    assert.equal(diagnostic.status, error.status);
    if (error.message) assert.equal(diagnostic.message, error.message);
  });
}

test('login diagnostics redact unknown messages, codes, nested secrets and thrown errors', async () => {
  const secret = 'DO-NOT-LOG-THIS-FIXTURE';
  const error = { code: secret, message: secret, access_token: secret, headers: { apikey: secret }, password: secret, status: 500 };
  for (const throws of [false, true]) {
    const { post } = loginHarness({ error, throws });
    const { result, logs } = await captureLogs(() => post(request(credentials)));
    assert.equal(result.status, 503);
    assert.ok(!JSON.stringify(logs).includes(secret));
    assert.ok(!JSON.stringify(await result.json()).includes(secret));
    assert.deepEqual(JSON.parse(logs[0][1]), { code: 'unknown', status: 500, message: 'Auth error details withheld' });
  }
});

test('login keeps passwords intact, normalizes email and ignores client-supplied admin role', async () => {
  const { post, calls } = loginHarness();
  const response = await post(request({ ...credentials, role: 'admin', next: '/admin' }));
  assert.deepEqual(calls, [{ email: 'customer@example.invalid', password: credentials.password }]);
  assert.deepEqual(await response.json(), { ok: true, role: 'customer', redirectTo: '/unauthorized' });
});

test('login uses the database role and restricts redirects to the site', async () => {
  const { post } = loginHarness({ role: 'admin' });
  for (const next of ['https://evil.example', '//evil.example', '/\\evil.example', '/\r\nevil']) {
    const response = await post(request({ ...credentials, next }));
    assert.deepEqual(await response.json(), { ok: true, role: 'admin', redirectTo: '/admin' });
  }
  const response = await post(request({ ...credentials, next: '/admin/orders' }));
  assert.equal((await response.json()).redirectTo, '/admin/orders');
});

test('login rejects malformed input before contacting Supabase and treats a missing user as service failure', async () => {
  const { post, calls } = loginHarness();
  for (const body of [null, {}, { email: 'bad', password: 'fixture' }]) assert.equal((await post(request(body))).status, 400);
  assert.equal(calls.length, 0);
  const missing = loginHarness({ user: null });
  assert.equal((await captureLogs(() => missing.post(request(credentials)))).result.status, 503);
});

test('admin authorization verifies server user and profile; customers are denied and admins allowed', async () => {
  for (const role of ['customer', 'admin', null]) {
    const load = loader({
      react: { cache: fn => fn },
      'next/server': { connection: async () => {} },
      'next/navigation': { redirect: location => { throw new Error(location); } },
      '@/lib/supabase/server': { createSupabaseServerClient: async () => ({
        auth: { getUser: async () => ({ data: { user: { id: 'fixture-user' } }, error: null }) },
        from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: role ? { id: 'fixture-user', role, display_name: 'Fixture' } : null, error: null }) }) }) }),
      }) },
    });
    const dal = load('lib/auth/dal.ts');
    assert.equal((await dal.requireAdminApi()).ok, role === 'admin');
    if (role === 'admin') assert.equal((await dal.requireAdminPage()).role, 'admin');
    else await assert.rejects(dal.requireAdminPage(), /unauthorized/);
  }
});

test('session endpoint returns 200 user:null for anonymous visitors, not proof of login', async () => {
  const load = loader({ '@/lib/auth/dal': { getAuthContext: async () => ({ status: 'anonymous' }) } });
  const response = await load('app/api/auth/session/route.ts').GET();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { user: null });
});

test('server client uses cookie storage and propagates session cookie writes', async () => {
  let options;
  const writes = [];
  const existing = [{ name: 'sb-fixture', value: 'test-only' }];
  const load = loader({
    '@supabase/ssr': { createServerClient: (_url, _key, config) => { options = config; return {}; } },
    'next/headers': { cookies: async () => ({ getAll: () => existing, set: (...args) => writes.push(args) }) },
    './env': { getSupabaseEnv: () => ({ supabaseUrl: 'https://fixture.supabase.co', supabaseAnonKey: 'fixture-key' }), SUPABASE_COOKIE_OPTIONS: { path: '/', sameSite: 'lax' } },
  });
  await load('lib/supabase/server.ts').createSupabaseServerClient();
  assert.deepEqual(options.cookies.getAll(), existing);
  options.cookies.setAll([{ name: 'sb-fixture', value: 'updated-fixture', options: { path: '/', sameSite: 'lax' } }]);
  assert.deepEqual(writes, [['sb-fixture', 'updated-fixture', { path: '/', sameSite: 'lax' }]]);
});

test('proxy refresh forwards cookie and no-store updates to browser and downstream request', async () => {
  const { NextRequest } = require('next/server');
  const load = loader({
    '@supabase/ssr': { createServerClient: (_url, _key, config) => ({ auth: { getClaims: async () => {
      config.cookies.setAll([{ name: 'sb-fixture', value: 'refreshed-fixture', options: { path: '/' } }], { 'Cache-Control': 'private, no-store' });
      return { data: {}, error: null };
    } } }) },
    './env': { getSupabaseEnv: () => ({ supabaseUrl: 'https://fixture.supabase.co', supabaseAnonKey: 'fixture-key' }), SUPABASE_COOKIE_OPTIONS: { path: '/' } },
  });
  const req = new NextRequest('http://localhost:3000/shop');
  const response = await load('lib/supabase/proxy.ts').updateSupabaseSession(req);
  assert.equal(req.cookies.get('sb-fixture').value, 'refreshed-fixture');
  assert.equal(response.cookies.get('sb-fixture').value, 'refreshed-fixture');
  assert.match(response.headers.get('cache-control'), /no-store/);
});

test('logout invokes Supabase signOut so its cookie adapter expires the session', async () => {
  let signedOut = false;
  const load = loader({ '@/lib/supabase/server': { createSupabaseServerClient: async () => ({ auth: { signOut: async () => { signedOut = true; return { error: null }; } } }) } });
  const response = await load('app/api/auth/logout/route.ts').POST(request({}));
  assert.equal(signedOut, true);
  assert.deepEqual(await response.json(), { ok: true });
  assert.match(response.headers.get('cache-control'), /no-store/);
});

for (const route of ['login', 'register', 'logout', 'forgot-password', 'update-password']) {
  test(`${route} rejects cross-origin and missing-Origin requests before touching Auth`, async () => {
    let calls = 0;
    const load = loader({ '@/lib/supabase/server': { createSupabaseServerClient: async () => { calls++; throw new Error('Must not reach Auth'); } } });
    const post = load(`app/api/auth/${route}/route.ts`).POST;
    for (const origin of [null, 'https://attacker.invalid', 'null', 'http://localhost:3000.attacker.invalid']) {
      const req = new Request(`http://localhost:3000/api/auth/${route}`, {method:'POST', headers: origin ? {origin} : {}});
      const response = await post(req);
      assert.equal(response.status, 403);
      assert.match(response.headers.get('cache-control'), /no-store/);
    }
    assert.equal(calls, 0);
  });
}
