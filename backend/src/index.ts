import 'dotenv/config';
import { buildApp } from './app.js';
import { composeDependencies } from './composition-root.js';
import { disconnectPrisma } from './infrastructure/persistence/prisma-client.js';

const deps = composeDependencies();
const app = buildApp(deps);
const PORT = Number(process.env.PORT ?? 3001);

const server = app.listen(PORT, () => {
  console.log(`[backend] listening on http://localhost:${PORT}`);
});

const shutdown = async (signal: string): Promise<void> => {
  console.log(`[backend] received ${signal}, shutting down...`);
  server.close(() => {
    void disconnectPrisma().finally(() => process.exit(0));
  });
};

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
