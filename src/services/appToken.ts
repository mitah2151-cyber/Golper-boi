/**
 * Reads the optional client access token from Vite env (VITE_APP_TOKEN)
 * and builds the x-app-token header object without hardcoding any secret.
 */
export function getAppToken(): string {
  try {
    const raw = (import.meta.env?.VITE_APP_TOKEN as string | undefined)?.trim();
    return raw ?? '';
  } catch {
    return '';
  }
}

export function getAppTokenHeaders(
  extra?: Record<string, string>
): Record<string, string> {
  const token = getAppToken();
  if (!token) {
    return extra ? { ...extra } : {};
  }
  return {
    ...(extra ?? {}),
    'x-app-token': token,
  };
}
