/**
 * Turns Pakistani numbers into the stored format +92XXXXXXXXXX.
 * Accepts 0300 1234567, 03001234567, 923001234567, +92 300 1234567.
 * Returns null when the number is not a valid Pakistani mobile number.
 */
export function normalizePkMobile(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "");
  let rest: string | null = null;
  if (/^\+92\d+$/.test(digits)) rest = digits.slice(3);
  else if (/^0092\d+$/.test(digits)) rest = digits.slice(4);
  else if (/^92\d+$/.test(digits)) rest = digits.slice(2);
  else if (/^0\d+$/.test(digits)) rest = digits.slice(1);
  if (!rest || !/^3\d{9}$/.test(rest)) return null;
  return `+92${rest}`;
}

/** +923001234567 -> 0300 1234567 */
export function formatPkMobile(stored: string): string {
  const rest = stored.replace(/^\+92/, "");
  return `0${rest.slice(0, 3)} ${rest.slice(3)}`;
}
