export function privateBeta() {
  return process.env.SP_PRIVATE_BETA === "1";
}
export function addresses(list = process.env.SP_PILOT_EMAILS || "") {
  return [
    ...new Set(
      list
        .split(/[,;\n]/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
}
export function invited(
  email: string,
  list = process.env.SP_PILOT_EMAILS,
  closed = privateBeta(),
) {
  if (!list?.trim()) return !closed;
  return addresses(list).includes(email.trim().toLowerCase());
}
export function participant(email: string) {
  return !privateBeta() || invited(email);
}
