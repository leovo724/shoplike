const API_BASE = '/api/livestream';

export interface CreateStreamResponse {
  roomName: string;
  token: string;
  wsUrl: string;
}

export interface JoinStreamResponse {
  token: string;
  wsUrl: string;
}

export async function createStream(merchantId: string, title?: string, signal?: AbortSignal): Promise<CreateStreamResponse> {
  const res = await fetch(`${API_BASE}/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ merchantId, title: title ?? '' }),
    signal,
  });
  if (!res.ok) throw new Error('Failed to create stream');
  return res.json() as Promise<CreateStreamResponse>;
}

export interface ActiveStream {
  roomName: string;
  merchantId: string;
  title: string;
  startTime: number;
  viewerCount: number;
}

export async function getActiveStreams(): Promise<ActiveStream[]> {
  const res = await fetch(`${API_BASE}/list`);
  if (!res.ok) throw new Error('Failed to fetch streams');
  return res.json() as Promise<ActiveStream[]>;
}

export async function joinStream(roomId: string, username: string): Promise<JoinStreamResponse> {
  const res = await fetch(`${API_BASE}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roomId, username }),
  });
  if (!res.ok) {
    if (res.status === 403) throw new Error('You are blocked from this stream');
    throw new Error('Failed to join stream');
  }
  return res.json() as Promise<JoinStreamResponse>;
}

export async function endStream(roomId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/${roomId}/end`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to end stream');
}

export async function kickParticipant(roomId: string, identity: string): Promise<void> {
  const res = await fetch(`${API_BASE}/${roomId}/kick`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity }),
  });
  if (!res.ok) throw new Error('Failed to kick participant');
}

export async function blockParticipant(roomId: string, identity: string): Promise<void> {
  const res = await fetch(`${API_BASE}/${roomId}/block`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity }),
  });
  if (!res.ok) throw new Error('Failed to block participant');
}
