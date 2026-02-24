export interface ChatMessage {
  type: 'chat';
  username: string;
  message: string;   // max 200 chars enforced before send
  timestamp: string; // ISO 8601
}
