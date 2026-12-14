import test from 'node:test';
import assert from 'node:assert/strict';
import { createAiSupportHandler } from './aiSupport.js';

function responseRecorder() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

function request(messages = [{ role: 'user', content: 'How do I create a business profile?' }]) {
  return {
    get(name) {
      return name.toLowerCase() === 'authorization' ? 'Bearer valid-session' : '';
    },
    body: { messages }
  };
}

function dependencies({ eligible = true, bedrockClient, userId = 'user-1' } = {}) {
  const calls = [];

  return {
    calls,
    options: {
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'public-anon-key',
      bedrockClient,
      modelId: 'amazon.nova-lite-v1:0',
      fetchImpl: async (url, options = {}) => {
        calls.push({ url, options });

        if (url.endsWith('/auth/v1/user')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ id: userId })
          };
        }

        if (url.endsWith('/rest/v1/rpc/has_active_ofsocio_creator_plan')) {
          return {
            ok: true,
            status: 200,
            json: async () => eligible
          };
        }

        throw new Error('Unexpected request');
      }
    }
  };
}

test('active Premium member can use AI Support', async () => {
  let command;
  const deps = dependencies({
    eligible: true,
    bedrockClient: {
      async send(value) {
        command = value;
        return {
          output: {
            message: {
              content: [{ text: 'Open your profile and choose Create Business Profile.' }]
            }
          }
        };
      }
    }
  });

  const handler = createAiSupportHandler(deps.options);
  const res = responseRecorder();

  await handler(request(), res);

  assert.equal(res.statusCode, 200);
  assert.match(res.body.reply, /Business Profile/);
  assert.equal(res.body.remaining, 19);
  assert.equal(command.input.modelId, 'amazon.nova-lite-v1:0');
  assert.match(command.input.system[0].text, /Ofsocio AI Support/);
  assert.equal(deps.calls.length, 2);
  assert.equal(
    deps.calls[1].options.headers.authorization,
    'Bearer valid-session'
  );
});

test('Free or ineligible member is rejected before Bedrock invocation', async () => {
  let invoked = false;
  const deps = dependencies({
    eligible: false,
    bedrockClient: {
      async send() { invoked = true; return {}; }
    }
  });

  const handler = createAiSupportHandler(deps.options);
  const res = responseRecorder();

  await handler(request(), res);

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.code, 'PREMIUM_REQUIRED');
  assert.equal(invoked, false);
});

test('unauthenticated request is rejected before Supabase or Bedrock calls', async () => {
  let invoked = false;
  const deps = dependencies({
    bedrockClient: {
      async send() { invoked = true; return {}; }
    }
  });

  const handler = createAiSupportHandler(deps.options);
  const res = responseRecorder();

  await handler({ get: () => '', body: { messages: [{ role: 'user', content: 'Help' }] } }, res);

  assert.equal(res.statusCode, 401);
  assert.equal(invoked, false);
  assert.equal(deps.calls.length, 0);
});

test('expired or invalid session is rejected', async () => {
  const deps = dependencies({
    bedrockClient: { async send() { return {}; } }
  });

  deps.options.fetchImpl = async () => ({
    ok: false,
    status: 401,
    json: async () => ({})
  });

  const handler = createAiSupportHandler(deps.options);
  const res = responseRecorder();

  await handler(request(), res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.code, 'INVALID_SESSION');
});

test('invalid message payload is rejected', async () => {
  const deps = dependencies({
    bedrockClient: { async send() { return {}; } }
  });

  const handler = createAiSupportHandler(deps.options);
  const res = responseRecorder();

  await handler(request([{ role: 'assistant', content: 'Hello' }]), res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.code, 'INVALID_MESSAGES');
});

test('Supabase entitlement verification uses the signed-in user token', async () => {
  const deps = dependencies({
    eligible: true,
    bedrockClient: { async send() { return { output: { message: { content: [{ text: 'Help' }] } } }; } }
  });

  const handler = createAiSupportHandler(deps.options);
  const res = responseRecorder();

  await handler(request(), res);

  assert.equal(res.statusCode, 200);
  assert.equal(deps.calls[1].url, 'https://example.supabase.co/rest/v1/rpc/has_active_ofsocio_creator_plan');
  assert.equal(deps.calls[1].options.method, 'POST');
  assert.equal(deps.calls[1].options.body, '{}');
  assert.equal(deps.calls[1].options.headers.apikey, 'public-anon-key');
  assert.equal(deps.calls[1].options.headers.authorization, 'Bearer valid-session');
});
