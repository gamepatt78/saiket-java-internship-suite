'use strict';

const config = require('./src/config');
const { createApp } = require('./src/app');

const { server, close } = createApp(config);

server.listen(config.port, config.host, () => {
  console.log(`Axiom Workbench listening on http://${config.host}:${config.port} (${config.nodeEnv})`);
});

function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  close().then(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
