import { io, type Socket } from 'socket.io-client';

import { getApiUrl } from './server';
import { getToken } from './api';

let socket: Socket | null = null;

/** One shared socket for the whole app, authenticated with the login token. */
export function getSocket(): Socket {
  if (socket && socket.connected) return socket;
  if (socket) {
    socket.auth = { token: getToken() };
    socket.connect();
    return socket;
  }
  socket = io(getApiUrl(), {
    transports: ['websocket'],
    auth: { token: getToken() },
    reconnection: true,
    reconnectionAttempts: 20,
    reconnectionDelay: 1000,
  });
  return socket;
}

export function closeSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
