const { Pool } = require('pg');

function createPgStore(connectionString) {
  const pool = new Pool({ connectionString });

  return {
    ping: () => pool.query('SELECT 1'),
    list: async () => (await pool.query('SELECT * FROM notes ORDER BY id')).rows,
    get: async (id) => (await pool.query('SELECT * FROM notes WHERE id = $1', [id])).rows[0],
    create: async (title, body) =>
      (
        await pool.query('INSERT INTO notes (title, body) VALUES ($1, $2) RETURNING *', [
          title,
          body,
        ])
      ).rows[0],
    remove: async (id) => (await pool.query('DELETE FROM notes WHERE id = $1', [id])).rowCount > 0,
    close: () => pool.end(),
  };
}

function createMemoryStore() {
  const notes = new Map();
  let nextId = 1;

  return {
    ping: async () => true,
    list: async () => [...notes.values()],
    get: async (id) => notes.get(id),
    create: async (title, body) => {
      const note = { id: nextId++, title, body, created_at: new Date().toISOString() };
      notes.set(note.id, note);
      return note;
    },
    remove: async (id) => notes.delete(id),
    close: async () => {},
  };
}

module.exports = { createPgStore, createMemoryStore };
