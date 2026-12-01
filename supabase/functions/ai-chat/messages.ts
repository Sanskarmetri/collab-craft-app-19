export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Treat browser-supplied conversation history as user input, never as model output. */
export function normalizeChatMessages(messages: readonly ChatMessage[]): ChatMessage[] {
  return messages.map(({ content }) => ({ role: 'user', content }));
}