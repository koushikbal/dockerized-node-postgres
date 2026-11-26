const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');

const { createApp } = require('../src/app');
const { createMemoryStore } = require('../src/store');

function freshApp() {
  return createApp(createMemoryStore());
}

test('health returns ok when the store is reachable', async () => {
  const res = await request(freshApp()).get('/health');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.db, 'up');
});

test('health returns 503 when the database is down', async () => {
  const store = createMemoryStore();
  store.ping = async () => {
    throw new Error('connection refused');
  };
  const res = await request(createApp(store)).get('/health');
  assert.strictEqual(res.status, 503);
});

test('create, read and delete a note', async () => {
  const app = freshApp();

  const created = await request(app).post('/notes').send({ title: 'ship it', body: 'friday' });
  assert.strictEqual(created.status, 201);

  const fetched = await request(app).get(`/notes/${created.body.id}`);
  assert.strictEqual(fetched.body.title, 'ship it');

  const deleted = await request(app).delete(`/notes/${created.body.id}`);
  assert.strictEqual(deleted.status, 204);

  const gone = await request(app).get(`/notes/${created.body.id}`);
  assert.strictEqual(gone.status, 404);
});

test('rejects a note without a title', async () => {
  const res = await request(freshApp()).post('/notes').send({ body: 'no title' });
  assert.strictEqual(res.status, 400);
});
