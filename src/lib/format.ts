export function formatPKR(amount: number): string {
  const safe = Math.round(Number(amount) || 0);
  return `PKR ${safe.toLocaleString('en-PK')}`;
}

export function getReadableErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (!raw) return fallback;
  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.error) {
        const inner = String(parsed.error);
        if (inner.toLowerCase().includes('missing or insufficient permissions')) {
          return 'Permission denied for this operation.';
        }
        return inner;
      }
    } catch {
      // fall through
    }
  }
  return raw;
}

export function calculateDiscountPercent(price: number, oldPrice?: number): number {
  if (!oldPrice || oldPrice <= price || oldPrice <= 0) return 0;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

export function calculateDeliveryFee(_subtotal: number): number {
  return 0;
}

export function isValidPakistaniPhone(phone: string): boolean {
  return /^03\d{9}$/.test(phone.trim());
}

export function buildSearchKeywords(name: string, brand: string, categoryId: string): string[] {
  const raw = `${name} ${brand} ${categoryId}`.toLowerCase();
  const tokens = raw
    .split(/[^a-z0-9]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  return Array.from(new Set(tokens)).slice(0, 20);
}

export function formatTimestamp(ts: any): string {
  if (!ts) return 'Just now';
  try {
    const date = typeof ts?.toDate === 'function' ? ts.toDate() : new Date(ts);
    if (isNaN(date.getTime())) return 'Just now';
    return date.toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Just now';
  }
}

export function formatDateTime(ts: any): string {
  if (!ts) return 'Just now';
  try {
    const date = typeof ts?.toDate === 'function' ? ts.toDate() : new Date(ts);
    if (isNaN(date.getTime())) return 'Just now';
    return date.toLocaleString('en-PK', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}
