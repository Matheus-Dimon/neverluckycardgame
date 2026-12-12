import React, { createContext, useContext, useState, useCallback } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { authAPI } from '../utils/api';

const WebSocketContext = createContext(null);

export function WebSocketProvider({ children }) {
  const [lastMessage, setLastMessage] = useState(null);
  const token = authAPI.getToken();

  const handleMessage = useCallback((msg) => {
    setLastMessage(msg);
  }, []);

  useWebSocket({ token, onMessage: handleMessage, enabled: !!token });

  return (
    <WebSocketContext.Provider value={{ lastMessage }}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocketContext() {
  return useContext(WebSocketContext);
}
