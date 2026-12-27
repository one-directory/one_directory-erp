export const SESSION_ENDED_EVENT = 'od:session-ended';

/**
 * fetch for this app's own API. When the server answers that the caller is no longer signed in,
 * AuthContext is told, and it brings back the sign-in screen.
 */
export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(input, init);
  if (response.status === 401) window.dispatchEvent(new Event(SESSION_ENDED_EVENT));
  return response;
}
