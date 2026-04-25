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
  const response = await fetch('/api/auth/session', { method: 'GET', cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Unable to resolve current user session.');
  }

  const payload = (await response.json()) as SessionPayload;
  const userId = payload.authenticated ? payload.user?.id : undefined;
  if (userId === undefined || userId === null) {
    throw new Error('User session is missing.');
  }

  return String(userId);
}

export async function getCurrentUserId(): Promise<string> {
  if (cachedUserId) return cachedUserId;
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
