import { createServer } from 'node:http';
import type { Server } from 'node:http';

/** Answers Docker's health check from inside the container. The port is never published. */
export function startHealthServer(port: number, isHealthy: () => boolean): Server {
  return createServer((_request, response) => {
    response.writeHead(isHealthy() ? 200 : 503, { 'content-type': 'text/plain' }).end(isHealthy() ? 'ok' : 'not ready');
  }).listen(port);
}
