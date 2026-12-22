import { useEffect, useRef } from 'react';
import { Client, ReconnectionTimeMode } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { API_BASE_URL } from '../config/api.js';

// Unify the WebSocket base with the REST base (config/api.js) so a single
// env var (VITE_API_URL) drives both. In dev API_BASE_URL is '' → same-origin,
// letting Vite's proxy route /ws to the backend. In prod it is the Render URL.
const API_BASE = API_BASE_URL || window.location.origin;

// The ERROR frame the server sends when it refuses the login (WebSocketAuthInterceptor): an
// expired or revoked session. The same token would be refused again, so the client stops; a new
// login brings a new token, and with it a new connection.
export const REFUSED = 'UNAUTHORIZED';

/**
 * The connection that hears this player's notifications. A dropped connection comes back in 2 s;
 * while it keeps failing (the server asleep or restarting) the wait doubles up to a minute, and a
 * successful connection starts over at 2 s. A refused login is not tried again.
 */
export function notificationsClient({ token, onMessage, socket = () => new SockJS(`${API_BASE}/ws`), reconnectDelay = 2000 }) {
  const client = new Client({
    webSocketFactory: socket,
    connectHeaders: { Authorization: `Bearer ${token}` },
    onConnect: () => {
      client.subscribe('/user/queue/notifications', (frame) => {
        try {
          const data = JSON.parse(frame.body);
          onMessage?.(data);
        } catch {
          // malformed frame — skip
        }
      });
    },
    reconnectDelay,
    reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
    maxReconnectDelay: 60000,
    onStompError: (frame) => {
      if (frame?.headers?.message === REFUSED) client.deactivate();
    },
  });
  return client;
}

export function useWebSocket({ token, onMessage, enabled = true }) {
  const clientRef = useRef(null);

  useEffect(() => {
    if (!token || !enabled) return;

    const client = notificationsClient({ token, onMessage });
    client.activate();
    clientRef.current = client;

    return () => {
      client.deactivate();
      clientRef.current = null;
    };
    // token and enabled are the only things that should re-trigger a connection
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, enabled]);

  return clientRef;
}
