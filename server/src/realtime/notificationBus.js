import { EventEmitter } from 'node:events';

/** Decouples the services (which publish) from the socket layer (which delivers). */
export const notificationBus = new EventEmitter();
