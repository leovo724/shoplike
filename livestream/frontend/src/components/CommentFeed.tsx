import { useEffect, useRef } from 'react';
import type { ChatMessage } from '../types/chat';

interface CommentFeedProps {
  messages: ChatMessage[];
}

const CommentFeed = ({ messages }: CommentFeedProps) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div
      style={{
        height: '300px',
        overflowY: 'auto',
        border: '1px solid #ddd',
        borderRadius: '4px',
        padding: '8px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
      }}
    >
      {messages.map((msg, i) => (
        <div key={i} style={{ fontSize: '14px' }}>
          <strong>{msg.username}</strong>: {msg.message}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
};

export default CommentFeed;
