import app from './app';
import { config } from './config/env';

const server = app.listen(config.port, () => {
  console.log(
    `🚀 Server running in ${config.nodeEnv} mode on http://localhost:${config.port}`
  );
});

server.on('error', (err: any) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${config.port} is already in use.`);
  } else {
    console.error('❌ Server failed to start:', err);
  }
  process.exit(1);
});

// Graceful shutdown handling
const handleShutdown = (signal: string) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
