// Opens the sign-in sheet from anywhere: a button, the prompt box, or the /signin page.
export type AuthOpen = { next?: string; mode?: "signin" | "signup"; note?: string; error?: string; closeTo?: string };
export function openAuth(opts: AuthOpen = {}) {
  window.dispatchEvent(new CustomEvent<AuthOpen>("fari:auth", { detail: opts }));
}
