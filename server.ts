/**
 * SafeMeds Africa — Full-Stack Server Entrypoint (server.ts)
 */

import { startSafeMedsServer, resolvePortAndHost } from './server/index.js';

const { port, host } = resolvePortAndHost();
startSafeMedsServer(port, host);
