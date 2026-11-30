import { validatePhone } from './bulkParser';

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportContactsToCsv(contacts, groups) {
  const groupMap = new Map(groups.map((g) => [g.id, g.name]));
  const headers = ['Name', 'Phone', 'Email', 'Group', 'Notes', 'Favorite'];
  const rows = contacts.map((c) => [
    escapeCsvCell(c.name),
    escapeCsvCell(c.phone),
    escapeCsvCell(c.email || ''),
    escapeCsvCell(groupMap.get(c.groupId) || 'Personal Contacts'),
    escapeCsvCell(c.notes || ''),
    escapeCsvCell(c.isFavorite ? 'Yes' : 'No'),
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

export function downloadCsvFile(csvContent, filename) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function parseCsvLine(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseContactsCsv(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const firstRow = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const hasHeader =
    firstRow.some((h) => ['name', 'phone', 'mobile', 'email', 'group', 'notes'].includes(h));

  const startIndex = hasHeader ? 1 : 0;
  const colIdx = {
    name: hasHeader ? firstRow.findIndex((h) => h.includes('name')) : 0,
    phone: hasHeader ? firstRow.findIndex((h) => h.includes('phone') || h.includes('mobile') || h.includes('number')) : 1,
    email: hasHeader ? firstRow.findIndex((h) => h.includes('email')) : 2,
    group: hasHeader ? firstRow.findIndex((h) => h.includes('group')) : 3,
    notes: hasHeader ? firstRow.findIndex((h) => h.includes('note')) : 4,
  };

  if (colIdx.name === -1) colIdx.name = 0;
  if (colIdx.phone === -1) colIdx.phone = 1;

  const results = [];
  for (let i = startIndex; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    const name = cells[colIdx.name] || '';
    const phone = cells[colIdx.phone] || '';
    const email = colIdx.email >= 0 ? cells[colIdx.email] || '' : '';
    const groupName = colIdx.group >= 0 ? cells[colIdx.group] || '' : '';
    const notes = colIdx.notes >= 0 ? cells[colIdx.notes] || '' : '';
    const phoneCheck = validatePhone(phone);

    results.push({
      rowId: `csv_${i}_${Date.now()}`,
      name,
      phone,
      email,
      groupName,
      notes,
      isValid: Boolean(name.trim()) && phoneCheck.valid,
      error: !name.trim() ? 'Missing name' : phoneCheck.valid ? '' : phoneCheck.reason,
    });
  }
  return results;
}
