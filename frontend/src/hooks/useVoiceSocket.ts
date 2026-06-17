import { useEffect, useRef } from 'react';

export const useVoiceSocket = (url: string) => {
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    socketRef.current = new WebSocket(url);
    socketRef.current.onmessage = (msg) => {
      // Process Parakeet-ASR transcription from WS
    };
    return () => socketRef.current?.close();
  }, [url]);

  return socketRef.current;
};
