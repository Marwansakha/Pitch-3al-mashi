const MAX_MESSAGES = 200;

export function emptyThread() {
  return { messages: [] };
}

export function appendThread(existing, message) {
  const prior = existing && Array.isArray(existing.messages) ? existing.messages : [];
  const messages = prior.concat(message);
  return { messages: messages.length > MAX_MESSAGES ? messages.slice(messages.length - MAX_MESSAGES) : messages };
}

export function botReply(text, messageId, at) {
  return {
    id: crypto.randomUUID(),
    from: "bot",
    text: String(text || "").slice(0, 4000),
    at: at || new Date().toISOString(),
    replyTo: messageId || null
  };
}
