export function sanitizePlainText(value: string) {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s{3,}/g, "  ")
    .trim();
}

export function containsSuspiciousPayload(value: string) {
  return /(<script|javascript:|onerror=|onload=|union\s+select|drop\s+table|insert\s+into|delete\s+from|--|;\s*(select|drop|insert|delete|update))/i.test(value);
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function createMathCaptcha() {
  const left = Math.floor(Math.random() * 7) + 2;
  const right = Math.floor(Math.random() * 7) + 2;

  return {
    left,
    right,
    answer: left + right,
  };
}
