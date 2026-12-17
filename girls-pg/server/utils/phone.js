// Turns what a person types into a standard +91XXXXXXXXXX style number, or null if it is not valid
export function normalizePhone(input) {
  if (!input) return null;
  let s = String(input).replace(/[\s\-()]/g, "");
  if (s.startsWith("00")) s = "+" + s.slice(2);

  if (s.startsWith("+")) return /^\+\d{10,15}$/.test(s) ? s : null;
  if (/^[6-9]\d{9}$/.test(s)) return "+91" + s;          // 10-digit Indian mobile
  if (/^91[6-9]\d{9}$/.test(s)) return "+" + s;           // 91XXXXXXXXXX
  if (/^0[6-9]\d{9}$/.test(s)) return "+91" + s.slice(1); // 0XXXXXXXXXX
  return null;
}

export const maskPhone = (p) => p.slice(0, -4).replace(/\d/g, "*") + p.slice(-4);

export function maskEmail(email) {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 2)}***@${domain}`;
}
