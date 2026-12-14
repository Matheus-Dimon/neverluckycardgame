import { useEffect, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { API_BASE_URL } from '../config/api.js';

// Unify the WebSocket base with the REST base (config/api.js) so a single
// env var (VITE_API_URL) drives both. In dev API_BASE_URL is '' → same-origin,
// letting Vite's proxy route /ws to the backend. In prod it is the Render URL.
const API_BASE = API_BASE_URL || window.location.origin;

export function useWebSocket({ token, onMessage, enabled = true }) {
  const clientRef = useRef(null);

  useEffect(() => {
    if (!token || !enabled) return;

    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_BASE}/ws`),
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
      reconnectDelay: 2000,
      onStompError: () => {},   // suppress console noise on auth failure
    });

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
