const express = require('express');

// The store is passed in so tests can use an in-memory version
// and the real app can use Postgres.
function createApp(store) {
  const app = express();
  app.use(express.json());

  app.get('/health', async (req, res) => {
    try {
      await store.ping();
      res.json({ status: 'ok', db: 'up' });
    } catch (err) {
      res.status(503).json({ status: 'degraded', db: 'down' });
    }
  });

  app.get('/notes', async (req, res, next) => {
    try {
      res.json(await store.list());
    } catch (err) {
      next(err);
    }
  });

  app.post('/notes', async (req, res, next) => {
    const { title, body } = req.body || {};
    if (!title) {
      return res.status(400).json({ error: 'title is required' });
    }
    try {
      res.status(201).json(await store.create(title, body || ''));
    } catch (err) {
      next(err);
    }
  });

  app.get('/notes/:id', async (req, res, next) => {
    try {
      const note = await store.get(Number(req.params.id));
      if (!note) return res.status(404).json({ error: 'note not found' });
      res.json(note);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/notes/:id', async (req, res, next) => {
    try {
      const removed = await store.remove(Number(req.params.id));
      if (!removed) return res.status(404).json({ error: 'note not found' });
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  });

  return app;
}

module.exports = { createApp };
