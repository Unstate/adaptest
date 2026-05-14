export const russianPhonePattern = /^\+7 \d{3} \d{3} \d{2} \d{2}$/;

export function formatRussianPhone(value: unknown) {
  const digits = String(value ?? "").replace(/\D/g, "");
  let nationalDigits = digits;

  if (nationalDigits.length === 11 && nationalDigits.startsWith("8")) {
    nationalDigits = `7${nationalDigits.slice(1)}`;
  }
  if (nationalDigits.length === 10) {
    nationalDigits = `7${nationalDigits}`;
  }
  if (nationalDigits.length > 11) {
    nationalDigits = nationalDigits.slice(0, 11);
  }

  if (!nationalDigits.startsWith("7")) {
    nationalDigits = `7${nationalDigits.slice(0, 10)}`;
  }

  const rest = nationalDigits.slice(1);
  const parts = [
    rest.slice(0, 3),
    rest.slice(3, 6),
    rest.slice(6, 8),
    rest.slice(8, 10),
  ].filter(Boolean);

  return parts.length ? `+7 ${parts.join(" ")}` : "+7 ";
}

export function isRussianPhone(value: unknown) {
  return russianPhonePattern.test(String(value ?? "").trim());
}
