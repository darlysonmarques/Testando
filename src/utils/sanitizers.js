export const MAX_FINANCE_BALANCE = 999999.99;

export const MAX_FINANCE_ENTRY_AMOUNT = 999999.99;

export const MAX_SUBSCRIPTION_AMOUNT = 999.99;

export const sanitizeIntMax = (raw, maxVal, maxLen = 4) => {
  const digits = String(raw ?? '').replace(/[^0-9]/g, '').slice(0, maxLen);
  if (!digits) return '';
  const num = parseInt(digits, 10);
  if (!Number.isFinite(num)) return '';
  return num > maxVal ? String(maxVal) : digits;
};

export const sanitizeDecimalMax = (raw, maxVal = 300, maxIntDigits = 3, maxDecDigits = 1) => {
  const str = String(raw ?? '').replace(/[^0-9.,]/g, '');
  const sepMatch = str.match(/[.,]/);
  let result = '';
  if (!sepMatch) {
    result = str.slice(0, maxIntDigits);
  } else {
    const idx = sepMatch.index;
    const sep = sepMatch[0];
    const intPart = str.slice(0, idx).replace(/[^0-9]/g, '').slice(0, maxIntDigits);
    const decPart = str.slice(idx + 1).replace(/[^0-9]/g, '').slice(0, maxDecDigits);
    result = `${intPart}${sep}${decPart}`;
  }
  const parsed = parseFloat(result.replace(',', '.'));
  if (Number.isFinite(parsed) && parsed > maxVal) {
    return String(maxVal);
  }
  return result;
};

export const sanitizeDayOfMonth = (raw) => {
  const digits = String(raw ?? '').replace(/[^0-9]/g, '').slice(0, 2);
  if (!digits) return '';
  const num = parseInt(digits, 10);
  if (!Number.isFinite(num) || num <= 0) return '';
  return num > 31 ? '31' : String(num);
};

export const sanitizeMoneyInput = (raw, maxIntDigits = 6) => {
  const str = String(raw ?? '').replace(/[^0-9.,]/g, '');
  const sepMatch = str.match(/[.,]/);
  if (!sepMatch) {
    return str.slice(0, maxIntDigits);
  }
  const idx = sepMatch.index;
  const sep = sepMatch[0];
  const intPart = str.slice(0, idx).replace(/[^0-9]/g, '').slice(0, maxIntDigits);
  const decPart = str.slice(idx + 1).replace(/[^0-9]/g, '').slice(0, 2);
  return `${intPart}${sep}${decPart}`;
};

export const clampRirValue = (raw) => {
  const str = String(raw ?? '').trim();
  if (str === '') return 0;
  const num = Math.floor(Number(str));
  if (!Number.isFinite(num)) return 0;
  if (num < 0) return 0;
  if (num > 6) return 6;
  return num;
};
