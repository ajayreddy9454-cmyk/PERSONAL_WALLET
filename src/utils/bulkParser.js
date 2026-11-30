/**
 * Bulk Contact Notepad parser & phone validator.
 * Supports formats like:
 *   Father, 9876543210
 *   Mother - +1 555-012-3456
 *   Brother: 9876543212, brother@example.com, Lives in Austin
 *   Uncle 9876543213
 */

export function validatePhone(phone) {
  if (!phone) return { valid: false, reason: 'Missing phone number' };
  const cleaned = String(phone).trim();
  const digitsOnly = cleaned.replace(/[\s\-().+]/g, '');
  if (!/^\d+$/.test(digitsOnly)) {
    return { valid: false, reason: 'Phone must contain digits only' };
  }
  if (digitsOnly.length < 7 || digitsOnly.length > 15) {
    return { valid: false, reason: 'Phone must be 7–15 digits' };
  }
  return { valid: true, normalized: cleaned };
}

export function parseBulkContactLine(rawLine, index) {
  const line = rawLine.trim();
  if (!line) return null;

  let name = '';
  let phone = '';
  let email = '';
  let notes = '';

  // Strategy 1: Comma or pipe or semicolon separated
  if (/[,;|]/.test(line)) {
    const parts = line.split(/[,;|]/).map((p) => p.trim()).filter(Boolean);
    name = parts[0] || '';
    for (let i = 1; i < parts.length; i++) {
      const part = parts[i];
      if (!phone && /[\d]{5,}/.test(part.replace(/[\s\-().+]/g, ''))) {
        phone = part;
      } else if (!email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(part)) {
        email = part;
      } else {
        notes = notes ? `${notes}, ${part}` : part;
      }
    }
  } else if (/\s[-–—:]\s/.test(line)) {
    // Strategy 2: "Name - Phone" or "Name: Phone"
    const splitIdx = line.search(/\s[-–—:]\s/);
    name = line.slice(0, splitIdx).trim();
    phone = line.slice(splitIdx + 3).trim();
  } else {
    // Strategy 3: Trailing phone number after spaces, e.g., "Uncle 9876543213"
    const match = line.match(/^(.*?)\s+(\+?[\d][\d\s\-().]{5,})$/);
    if (match) {
      name = match[1].trim();
      phone = match[2].trim();
    } else {
      name = line;
    }
  }

  const phoneCheck = validatePhone(phone);
  const hasName = name.length >= 1;
  const isValid = hasName && phoneCheck.valid;

  let error = '';
  if (!hasName) error = 'Missing contact name';
  else if (!phoneCheck.valid) error = phoneCheck.reason;

  return {
    rowId: `bulk_${index}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    lineNumber: index + 1,
    name,
    phone,
    email,
    notes,
    isValid,
    error,
  };
}

export function parseBulkContactsText(text) {
  if (!text || !text.trim()) return [];
  const lines = text.split(/\r?\n/);
  const parsed = [];
  lines.forEach((line, idx) => {
    const item = parseBulkContactLine(line, idx);
    if (item) parsed.push(item);
  });
  return parsed;
}
