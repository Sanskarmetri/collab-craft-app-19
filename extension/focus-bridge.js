const trustedAppOrigins = new Set([
  'https://60740f4f-0f2e-451e-a6f4-51a143c53bf1.lovableproject.com',
  'https://id-preview--60740f4f-0f2e-451e-a6f4-51a143c53bf1.lovable.app',
  'https://collab-craft-app-19.lovable.app',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
]);

window.addEventListener('message', (event) => {
  if (event.source !== window || !trustedAppOrigins.has(event.origin)) return;

  const message = event.data;
  if (!message || typeof message !== 'object') return;

  if (message.type === 'FOCUS_START') {
    if (typeof message.sessionId !== 'string' || message.sessionId.trim().length === 0) return;
    chrome.runtime.sendMessage({ type: 'FOCUS_START', sessionId: message.sessionId });
    return;
  }

  if (message.type === 'FOCUS_END') {
    chrome.runtime.sendMessage({ type: 'FOCUS_END' });
  }
});