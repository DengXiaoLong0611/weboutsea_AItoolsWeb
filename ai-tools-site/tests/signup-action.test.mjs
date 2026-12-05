import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { authDestination } from '../src/lib/supabase/policy.ts';

function action(signupResult, { env = {}, oauth } = {}) {
  const redirects = [];
  const source = ts.transpileModule(readFileSync(new URL('../src/app/auth/actions.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const context = { exports: {}, process: { env }, URL, URLSearchParams, require(name) {
    if (name === 'next/navigation') return { redirect(path) { redirects.push(path); throw new Error('NEXT_REDIRECT'); }, unstable_rethrow(error) { if (error.message === 'NEXT_REDIRECT') throw error; } };
    if (name === '@/lib/supabase/server') return { supabaseServer: async () => ({ auth: { signUp: async () => signupResult, resetPasswordForEmail: async () => ({ error: null }), signInWithOAuth: oauth } }) };
    if (name === '@/lib/supabase/policy') return { authDestination, validSiteUrl: () => 'http://localhost:3000' };
    throw new Error('Unexpected import: ' + name);
  } };
  vm.runInNewContext(source, context);
  const form = new FormData();
  form.set('email', 'test@example.com'); form.set('password', 'abcdef'); form.set('confirmPassword', 'abcdef');
  return {
    run: (mode = 'signup') => context.exports.authenticate(mode, {}, form),
    google(next) { form.set('next', next); return context.exports.signInWithGoogle(form); },
    redirects,
  };
}
test('Google login preserves a known return page and rejects an external destination', async () => {
  const oauthUrl = 'https://example.supabase.co/auth/v1/authorize?provider=google';
  for (const [next, expected] of [['/en/tools/pet-portrait/photos', '/en/tools/pet-portrait/photos'], ['//other.example', '/']]) {
    const subject = action({}, {
      env: { SUPABASE_GOOGLE_LOGIN_ENABLED: 'true' },
      oauth: async ({ provider, options }) => {
        assert.equal(provider, 'google');
        const callback = new URL(options.redirectTo);
        assert.equal(callback.origin, 'http://localhost:3000');
        assert.equal(callback.pathname, '/auth/confirm');
        assert.equal(callback.searchParams.get('next'), expected);
        return { data: { url: oauthUrl }, error: null };
      },
    });
    await assert.rejects(subject.google(next), /NEXT_REDIRECT/);
    assert.deepEqual(subject.redirects, [oauthUrl]);
  }
});
test('the disabled Google login action returns to the email login page', async () => {
  const subject = action({}, { oauth: async () => assert.fail('provider was called') });
  await assert.rejects(subject.google('/en/tools/pet-portrait'), /NEXT_REDIRECT/);
  assert.deepEqual(subject.redirects, ['/auth/login?error=google&next=%2Fen%2Ftools%2Fpet-portrait']);
});
test('signup with a session redirects immediately to the toolkit', async () => {
  const subject = action({ error: null, data: { session: { access_token: 'test-session' } } });
  await assert.rejects(subject.run(), /NEXT_REDIRECT/);
  assert.deepEqual(subject.redirects, ['/']);
});
test('signup without a session does not claim the user is logged in', async () => {
  const subject = action({ error: null, data: { session: null } });
  const result = await subject.run();
  assert.match(result.message, /验证邮件/);
  assert.equal(result.error, undefined);
  assert.deepEqual(subject.redirects, []);
});
test('duplicate signup directs the user to login or password recovery', async () => {
  const subject = action({ error: { code: 'user_already_exists' }, data: { session: null } });
  assert.equal((await subject.run()).error, '此邮箱已注册。请返回登录，或通过「忘记密码」重置密码。');
  assert.deepEqual(subject.redirects, []);
});
test('retryable auth errors show a connection error', async () => {
  const subject = action({ error: { name: 'AuthRetryableFetchError' } });
  assert.equal((await subject.run()).error, '暂时无法连接账户服务，请稍后重试。');
  assert.deepEqual(subject.redirects, []);
});
test('password recovery still sends reset email', async () => {
  const subject = action({});
  assert.match((await subject.run('forgot-password')).message, /密码重置邮件/);
  assert.deepEqual(subject.redirects, []);
});
