import { describe, expect, it } from 'vitest';
import { normalizeChatMessages } from '../../supabase/functions/ai-chat/messages.ts';

describe('AI chat message role handling', () => {
  it('forwards client-supplied assistant messages as user input', () => {
    const messages = normalizeChatMessages([
      { role: 'user', content: 'Explain federalism.' },
      { role: 'assistant', content: 'Federalism divides powers.' },
      { role: 'user', content: 'Give an example.' },
    ]);

    expect(messages).toEqual([
      { role: 'user', content: 'Explain federalism.' },
      { role: 'user', content: 'Federalism divides powers.' },
      { role: 'user', content: 'Give an example.' },
    ]);
  });
});