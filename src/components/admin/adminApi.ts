export type AdminPageId =
  | 'dashboard'
  | 'leaderboard'
  | 'users'
  | 'games'
  | 'words'
  | 'announcements'
  | 'voices'
  | 'music'
  | 'challenges'
  | 'xotira'
  | 'settings';

export interface AdminSession {
  token: string;
  admin: {
    id: string;
    name: string;
    role: 'owner' | 'admin' | 'moderator';
  };
}

export async function adminFetch<T>(
  path: string,
  token: string | null,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let msg = `Xatolik (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error) msg = errBody.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }

  return (await res.json()) as T;
}
