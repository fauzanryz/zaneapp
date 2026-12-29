const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export function formatIDR(value: number) {
  return idrFormatter.format(value);
}

function compactDecimal(value: number) {
  return value.toFixed(1).replace('.', ',').replace(/,0$/, '');
}

export function formatIDRCompact(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (abs < 1_000_000) {
    return formatIDR(value);
  }
  if (abs < 1_000_000_000) {
    return `${sign}Rp ${compactDecimal(abs / 1_000_000)} jt`;
  }
  return `${sign}Rp ${compactDecimal(abs / 1_000_000_000)} M`;
}

export function formatFinanceDate(value: string) {
  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getLocalDateKey(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toLocalNoonIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date.toISOString();
}
