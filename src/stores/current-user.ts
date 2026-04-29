type SessionPayload = {
  authenticated?: boolean;
  user?: { id?: number | string };
};

let cachedUserId: string | null = null;
let inflightUserId: Promise<string> | null = null;

export function clearCurrentUserCache() {
  cachedUserId = null;
  inflightUserId = null;
}

async function fetchCurrentUserId(): Promise<string> {
  try {
    const response = await fetch('/api/auth/session', { method: 'GET', cache: 'no-store' });
    if (!response.ok) {
      return '';
    }

    const payload = (await response.json()) as SessionPayload;
    const userId = payload.authenticated ? payload.user?.id : undefined;
    if (userId === undefined || userId === null) {
      return '';
    }

    return String(userId);
  } catch {
    return '';
  }
}

export async function getCurrentUserId(): Promise<string> {
  if (cachedUserId !== null) return cachedUserId;
  if (!inflightUserId) {
    inflightUserId = fetchCurrentUserId()
      .then((userId) => {
        cachedUserId = userId;
        return userId;
      })
      .finally(() => {
        inflightUserId = null;
      });
  }
  return inflightUserId;
}
