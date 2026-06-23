const WEEK = 60 * 60 * 24 * 7;

// ponytail: token in a JS-readable cookie so middleware can gate routes without a server session store.
// Fine for an MVP; switch to httpOnly + refresh tokens if this ever holds real money.
export function setSession(token: string, role: string) {
  document.cookie = `bl_token=${token}; path=/; max-age=${WEEK}; samesite=lax`;
  document.cookie = `bl_role=${role}; path=/; max-age=${WEEK}; samesite=lax`;
}

export function clearSession() {
  document.cookie = "bl_token=; path=/; max-age=0";
  document.cookie = "bl_role=; path=/; max-age=0";
}

export function getRole(): string | null {
  if (typeof document === "undefined") return null;
  return document.cookie.match(/(?:^|; )bl_role=([^;]+)/)?.[1] ?? null;
}
