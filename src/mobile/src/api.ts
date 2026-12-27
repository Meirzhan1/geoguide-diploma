export type PlaceCard = {
  id: string;
  name: string;
  category: string;
  description: string;
  coordinates: { latitude: number; longitude: number };
  opening_hours: string | null;
  facts: { text: string; source_url: string }[];
};

export type PlaceResult =
  | { status: 'ready'; card: PlaceCard }
  | { status: 'not_found' }
  | { status: 'error' };

const TIMEOUT_MS = 10_000;

/** Requests one card. Every failure becomes a result, so callers never need try/catch. */
export async function fetchPlace(
  apiUrl: string,
  placeId: string,
  signal: AbortSignal,
): Promise<PlaceResult> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort);
  if (signal.aborted) abort();
  const timer = setTimeout(abort, TIMEOUT_MS);
  try {
    const response = await fetch(`${apiUrl}/places/${placeId}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (response.status === 404) return { status: 'not_found' };
    if (!response.ok) return { status: 'error' };
    const card = (await response.json()) as PlaceCard;
    // Never show a card for a place other than the one that was requested.
    return card.id === placeId ? { status: 'ready', card } : { status: 'error' };
  } catch {
    return { status: 'error' };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}
