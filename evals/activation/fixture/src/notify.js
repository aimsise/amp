// Notifications: currently a single email sender called inline by callers.
export function sendEmail(to, subject, body) {
  return { channel: 'email', to, subject, body, sentAt: null };
}
