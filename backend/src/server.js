import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { initializeRepository } from './models/repository.js';
import { registerSocketHandlers } from './sockets/socketHandler.js';
import { startSimulator, stopSimulator } from './services/simulatorService.js';
import { closePool } from './config/database.js';

async function bootstrap() {
  await initializeRepository();

  const app = createApp();
  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.clientUrl.split(',').map((s) => s.trim()),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  app.set('io', io);
  registerSocketHandlers(io);
  await startSimulator(io);

  httpServer.listen(env.port, () => {
    console.log(`[WeatherSense] Backend API & Socket.IO aktif di http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    console.log('\n[WeatherSense] Menghentikan server...');
    stopSimulator();
    io.close();
    httpServer.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[WeatherSense] Gagal menjalankan server:', err);
  process.exit(1);
});

