import test from 'node:test';
import assert from 'node:assert/strict';
import { createWritingAssistantHandler } from './writingAssistant.js';

function responseRecorder() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

function request(action = 'complete') {
  return {
    get(name) { return name.toLowerCase() === 'authorization' ? 'Bearer valid-session' : ''; },
    body: { action, draft: 'A community garden brings neighbors together.' }
  };
}

function dependencies(bedrockClient) {
  return {
    supabaseUrl: 'https://example.supabase.co',
    supabaseAnonKey: 'public-anon-key',
    bedrockClient,
    modelId: 'amazon.nova-lite-v1:0',
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ id: 'user-1' }) })
  };
}

test('authenticated writing request sends a Converse command and returns editable suggestion text', async () => {
  let command;
  const handler = createWritingAssistantHandler(dependencies({
    async send(value) {
      command = value;
      return { output: { message: { content: [{ text: 'Neighbors are growing a greener community together.' }] } } };
    }
  }));
  const res = responseRecorder();

  await handler(request('professional'), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.suggestion, 'Neighbors are growing a greener community together.');
  assert.equal(res.body.remaining, 19);
  assert.equal(command.input.modelId, 'amazon.nova-lite-v1:0');
  assert.equal(command.input.messages[0].content[0].text, request().body.draft);
  assert.match(command.input.system[0].text, /polished, professional/);
});

test('all supported writing actions remain available and shortening uses a smaller output budget', async () => {
  const observed = [];
  const handler = createWritingAssistantHandler(dependencies({
    async send(command) {
      observed.push(command.input);
      return { output: { message: { content: [{ text: 'Suggested post.' }] } } };
    }
  }));

  for (const action of ['complete', 'improve', 'professional', 'engaging', 'shorten', 'expand']) {
    const res = responseRecorder();
    await handler(request(action), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.suggestion, 'Suggested post.');
  }

  assert.equal(observed.length, 6);
  assert.equal(observed[4].inferenceConfig.maxTokens, 350);
  assert.equal(observed[5].inferenceConfig.maxTokens, 700);
});

test('authentication failure prevents Bedrock invocation', async () => {
  let invoked = false;
  const handler = createWritingAssistantHandler(dependencies({
    async send() { invoked = true; return {}; }
  }));
  const res = responseRecorder();

  await handler({ get: () => '', body: { action: 'complete', draft: 'A topic' } }, res);

  assert.equal(res.statusCode, 401);
  assert.equal(invoked, false);
});
