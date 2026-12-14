import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import socketClusterClient from 'socketcluster-client';
import { config, toBoolean } from '../utils/config';
import { useAuth } from './AuthContext';

type AGClientSocket = ReturnType<typeof socketClusterClient.create>;

type SocketClusterContextValue = {
  socket: AGClientSocket | null;
  connected: boolean;
  subscribe: (channelName: string, onMessage: (data: any) => void) => () => void;
};

const SocketClusterContext = createContext<SocketClusterContextValue | undefined>(undefined);

export const SocketClusterProvider = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  const socketRef = useRef<AGClientSocket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setConnected(false);
      return;
    }

    const hostname = config('SOCKETCLUSTER_HOST', 'ws.silica.ke');
    const port = parseInt(config('SOCKETCLUSTER_PORT', '443'), 10);
    const secure = toBoolean(config('SOCKETCLUSTER_SECURE', true));
    const path = config('SOCKETCLUSTER_PATH', '/socketcluster/');

    const client = socketClusterClient.create({
      hostname,
      port,
      secure,
      path,
      autoReconnect: true,
    });

    socketRef.current = client;

    (async () => {
      for await (const _event of client.listener('connect')) {
        setConnected(true);
      }
    })();

    (async () => {
      for await (const _event of client.listener('disconnect')) {
        setConnected(false);
      }
    })();

    return () => {
      client.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [isAuthenticated]);

  const subscribe = useCallback((channelName: string, onMessage: (data: any) => void) => {
    const client = socketRef.current;
    if (!client) return () => {};

    let active = true;
    const channel = client.subscribe(channelName);
    (async () => {
      for await (const data of channel) {
        if (!active) break;
        onMessage(data);
      }
    })();

    return () => {
      active = false;
      channel.unsubscribe();
    };
  }, []);

  return (
    <SocketClusterContext.Provider value={{ socket: socketRef.current, connected, subscribe }}>
      {children}
    </SocketClusterContext.Provider>
  );
};

export function useSocketCluster() {
  const ctx = useContext(SocketClusterContext);
  if (!ctx) throw new Error('useSocketCluster must be used within SocketClusterProvider');
  return ctx;
}
