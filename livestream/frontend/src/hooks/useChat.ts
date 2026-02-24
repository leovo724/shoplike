import { useState } from 'react';
import { useDataChannel } from '@livekit/components-react';
import type { ChatMessage } from '../types/chat';

const useChat = (username: string) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const { send } = useDataChannel('chat', (msg) => {
    try {
      const parsed = JSON.parse(new TextDecoder().decode(msg.payload)) as ChatMessage;
      setMessages((prev) => [...prev, parsed]);
    } catch {
      // Ignore malformed messages from other clients.
    }
  });

  const sendMessage = (text: string) => {
    const msg: ChatMessage = {
      type: 'chat',
      username,
      message: text.slice(0, 200),
      timestamp: new Date().toISOString(),
    };
    void send(new TextEncoder().encode(JSON.stringify(msg)), { reliable: true });
  };

  return { messages, sendMessage };
};

export default useChat;
