export function nationalPhoneDigits(value: string | null | undefined): string {
  const str = String(value ?? '').trim();
  if (!str) return '';
  let digits = str.replace(/\D/g, '');
  if (str.startsWith('+7')) digits = digits.slice(1);
  else if (digits.startsWith('8')) digits = digits.slice(1);
  else if (digits.length > 10 && digits.startsWith('7')) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export function formatPhoneInput(raw: string | null | undefined): string {
  const str = String(raw ?? '').trim();
  if (!str) return '';
  const digits = str.replace(/\D/g, '');
  if (!digits) return str.startsWith('+') ? '+' : '';
  let national: string;
  if (str.startsWith('+')) {
    national = digits.startsWith('7') ? digits.slice(1) : digits;
  } else {
    let d = digits;
    if (d.startsWith('8')) d = d.slice(1);
    else if (d.length > 10 && d.startsWith('7')) d = d.slice(1);
    national = d;
  }
  national = national.slice(0, 10);
  if (!national) {
    if (str.startsWith('+')) return '+7';
    return digits === '8' ? '+7' : '';
  }
  let out = `+7 (${national.slice(0, 3)}`;
  if (national.length > 3) out += ')';
  if (national.length > 3) out += ` ${national.slice(3, 6)}`;
  if (national.length > 6) out += `-${national.slice(6, 8)}`;
  if (national.length > 8) out += `-${national.slice(8, 10)}`;
  return out;
}

export function isCompletePhone(value: string | null | undefined): boolean {
  return nationalPhoneDigits(value).length === 10;
}
