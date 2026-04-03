import sanitizeHtml from 'sanitize-html';

export function sanitizeText(input: string): string {
  const stripped = sanitizeHtml(input, { allowedTags: [], allowedAttributes: {} });
  return stripped.trim();
}

export function sanitizeObject<T extends Record<string, any>>(obj: T, fields: string[]): T {
  const result = { ...obj };
  for (const field of fields) {
    if (typeof result[field] === 'string') {
      (result as any)[field] = sanitizeText(result[field]);
    }
  }
  return result;
}
