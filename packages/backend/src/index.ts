import { loadConfig } from './config/index.js';
import { buildServer } from './server.js';

async function main() {
  const config = loadConfig();
  const server = await buildServer(config);

  const shutdown = async (signal: string) => {
    server.log.info(`Received ${signal}. Starting graceful shutdown...`);
    try {
      await server.close();
      server.log.info('Server successfully closed.');
      process.exit(0);
    } catch (err) {
      server.log.error({ err }, 'Error during graceful shutdown');
      process.exit(1);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  try {
    const address = await server.listen({
      port: config.PORT,
      host: config.HOST,
    });
    server.log.info(`OnCampus API Server running at ${address} in ${config.NODE_ENV} mode`);
  } catch (err) {
    server.log.error({ err }, 'Fatal error starting server');
    process.exit(1);
  }
}

main();
