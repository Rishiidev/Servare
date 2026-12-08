/** Optional PIN screen lock. NOTE: this locks the UI; it does not encrypt the data stored in the browser. */
const KEY = "servare:pin";
const FAILS = "servare:pin:fails";

interface PinRecord { salt: string; hash: string; iter: number; len: number }
const ls = () => (typeof localStorage === "undefined" ? null : localStorage);
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

async function derive(pin: string, saltHex: string, iter: number): Promise<string> {
  const salt = new Uint8Array(saltHex.match(/../g)!.map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256));
}

export const validPin = (p: string) => /^\d{4,6}$/.test(p);
export function hasPin(): boolean { try { return !!ls()?.getItem(KEY); } catch { return false; } }
export function pinLength(): number { try { return (JSON.parse(ls()?.getItem(KEY) ?? "{}") as PinRecord).len ?? 4; } catch { return 4; } }

export async function setPin(pin: string) {
  if (!validPin(pin)) throw new Error("PIN must be 4 to 6 digits.");
  const saltHex = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const iter = 150_000;
  const rec: PinRecord = { salt: saltHex, iter, hash: await derive(pin, saltHex, iter), len: pin.length };
  ls()?.setItem(KEY, JSON.stringify(rec));
  ls()?.removeItem(FAILS);
}
export function clearPin() { ls()?.removeItem(KEY); ls()?.removeItem(FAILS); }

/** Milliseconds the user must still wait after too many wrong attempts (5 wrong = 30s, doubling). */
export function lockoutRemaining(now = Date.now()): number {
  try { const f = JSON.parse(ls()?.getItem(FAILS) ?? "null") as { n: number; until: number } | null; return f ? Math.max(0, f.until - now) : 0; } catch { return 0; }
}

export async function verifyPin(pin: string, now = Date.now()): Promise<boolean> {
  if (lockoutRemaining(now) > 0) return false;
  const raw = ls()?.getItem(KEY);
  if (!raw) return true;
  const rec = JSON.parse(raw) as PinRecord;
  const ok = (await derive(pin, rec.salt, rec.iter)) === rec.hash;
  if (ok) { ls()?.removeItem(FAILS); return true; }
  const prev = JSON.parse(ls()?.getItem(FAILS) ?? "null") as { n: number; until: number } | null;
  const n = (prev?.n ?? 0) + 1;
  ls()?.setItem(FAILS, JSON.stringify({ n, until: n >= 5 ? now + 30_000 * 2 ** Math.min(4, Math.floor(n / 5) - 1) : 0 }));
  return false;
}
