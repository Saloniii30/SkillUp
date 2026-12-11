import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';

const source = await readFile('backend.js', 'utf8');

function setup(client, fetch) {
  const dom = new JSDOM('', { url: 'http://localhost:4173', runScripts: 'outside-only' });
  dom.window.supabase = { createClient: () => client };
  dom.window.fetch = fetch;
  runInContext(source, dom.getInternalVMContext());
  return { dom, backend: runInContext('SkillUpBackend', dom.getInternalVMContext()) };
}

test('AI calls require login and send only the user token and public key', async () => {
  let request;
  const { dom, backend } = setup(
    {
      auth: {
        getSession: async () => ({ data: { session: { access_token: 'user-jwt' } } }),
      },
    },
    async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ answer: 'A tutor response' }) };
    },
  );
  try {
    assert.equal(await backend.askTutor({ question: 'Hello' }), 'A tutor response');
    assert.match(request.url, /functions\/v1\/ai-tutor$/);
    assert.equal(request.options.headers.Authorization, 'Bearer user-jwt');
    assert.match(request.options.headers.apikey, /^sb_publishable_/);
    assert.equal(JSON.parse(request.options.body).question, 'Hello');
    assert.equal(request.options.headers.OPENAI_API_KEY, undefined);
  } finally {
    dom.window.close();
  }
});

test('logged-out AI requests do not reach the server', async () => {
  let called = false;
  const { dom, backend } = setup(
    {
      auth: { getSession: async () => ({ data: { session: null } }) },
    },
    async () => {
      called = true;
    },
  );
  try {
    await assert.rejects(backend.generateQuiz({ courseId: 'python' }), /log in/);
    assert.equal(called, false);
  } finally {
    dom.window.close();
  }
});

test('server configuration failures retain their useful error message', async () => {
  const { dom, backend } = setup(
    {
      auth: {
        getSession: async () => ({ data: { session: { access_token: 'user-jwt' } } }),
      },
    },
    async () => ({
      ok: false,
      json: async () => ({ error: 'Apply the latest quiz database migration.' }),
    }),
  );
  try {
    await assert.rejects(
      backend.generateQuiz({ courseId: 'python' }),
      /latest quiz database migration/,
    );
  } finally {
    dom.window.close();
  }
});

test('failed cloud hydration does not erase saved local data', async () => {
  const chain = {
    select() {
      return this;
    },
    eq() {
      return this;
    },
    not() {
      return this;
    },
    order() {
      return this;
    },
    then(resolve) {
      return Promise.resolve({ error: { message: 'Missing table' } }).then(resolve);
    },
  };
  const { dom, backend } = setup({ from: () => chain });
  try {
    const key = 'skillup_adaptive_history_v3_test@example.com';
    dom.window.localStorage.setItem(key, '[{"id":"saved"}]');
    await assert.rejects(
      backend.hydrate({ id: 'user', email: 'test@example.com' }),
      /both database migrations/,
    );
    assert.equal(dom.window.localStorage.getItem(key), '[{"id":"saved"}]');
  } finally {
    dom.window.close();
  }
});
