// Turns Supabase auth errors into sentences a person can act on.
export function authMessage(raw?: string | null): string {
  const m = (raw || "").toLowerCase();
  if (!m) return "";
  if (m.includes("invalid login")) return "That email and password don't match. Check both, or sign in with an email link instead.";
  if (m.includes("email not confirmed")) return "Confirm your email first. Open the link we sent you, or send it again below.";
  if (m.includes("already registered") || m.includes("already been registered")) return "That email already has an account. Sign in instead.";
  if (m.includes("password should") || m.includes("weak")) return "Use a longer password: at least 8 characters, with a mix of letters and numbers.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return "Too many tries in a short time. Wait a minute, then try again.";
  if (m.includes("same password") || m.includes("different from the old")) return "Pick a password you haven't used here before.";
  if (m.includes("expired") || m.includes("invalid") && m.includes("link")) return "That link has expired. Ask for a new one below.";
  if (m.includes("network") || m.includes("fetch")) return "No connection. Check your internet and try again.";
  return "Something went wrong on our side. Try again in a moment.";
}

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Only same-site paths are allowed as a destination after sign-in.
export function safeNext(next?: string | null, fallback = "/make") {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

// 1–4 rough strength score for the password meter.
export function strength(p: string) {
  if (!p) return 0;
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
  return Math.max(1, Math.min(4, s));
}
