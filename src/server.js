const { createApp } = require('./app');
const { createPgStore } = require('./store');

const port = Number(process.env.PORT || 3000);
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

const store = createPgStore(databaseUrl);
const server = createApp(store).listen(port, () => {
  console.log(`notes-api listening on port ${port}`);
});

// Docker sends SIGTERM on "docker stop". Finish in-flight requests,
// close the DB pool, then exit instead of getting killed after 10s.
function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    await store.close();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
