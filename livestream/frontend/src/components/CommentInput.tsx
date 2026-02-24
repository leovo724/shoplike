import { useState } from 'react';

interface CommentInputProps {
  onSend: (message: string) => void;
}

const MAX_LENGTH = 200;

const CommentInput = ({ onSend }: CommentInputProps) => {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const trimmed = input.trim();
      if (!trimmed) return;
      onSend(trimmed);
      setInput('');
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={MAX_LENGTH}
        placeholder="Send a message... (Enter to send)"
        rows={2}
        style={{ width: '100%', resize: 'none', boxSizing: 'border-box', padding: '6px' }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '12px', color: input.length >= MAX_LENGTH ? 'red' : '#888' }}>
          {input.length}/{MAX_LENGTH}
        </span>
        <button type="submit" disabled={!input.trim()}>
          Send
        </button>
      </div>
    </form>
  );
};

export default CommentInput;
