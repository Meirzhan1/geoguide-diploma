import { photoUploadForm, type Photo } from './photo';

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

export type RecognitionResult =
  | { status: 'recognized'; placeId: string }
  | { status: 'unknown' }
  | { status: 'rejected'; message: string }
  | { status: 'error' };

const CARD_TIMEOUT_MS = 10_000;
// The first upload can wait about 6 s while the server prepares its reference photos.
const RECOGNITION_TIMEOUT_MS = 30_000;

/** Every network failure, timeout or unreadable reply becomes an error result, never an exception. */
async function request<T>(
  url: string,
  init: RequestInit,
  signal: AbortSignal,
  timeoutMs: number,
  read: (response: Response) => Promise<T>,
): Promise<T | { status: 'error' }> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort);
  if (signal.aborted) abort();
  const timer = setTimeout(abort, timeoutMs);
  try {
    const response = await fetch(url, {
      ...init,
      headers: { Accept: 'application/json', ...(init.headers as Record<string, string> | undefined) },
      signal: controller.signal,
    });
    return await read(response);
  } catch {
    return { status: 'error' };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}

export function fetchPlace(
  apiUrl: string,
  placeId: string,
  signal: AbortSignal,
): Promise<PlaceResult> {
  return request<PlaceResult>(
    `${apiUrl}/places/${placeId}`,
    {},
    signal,
    CARD_TIMEOUT_MS,
    async (response) => {
      if (response.status === 404) return { status: 'not_found' };
      if (!response.ok) return { status: 'error' };
      const card = (await response.json()) as PlaceCard;
      // Never show a card for a place other than the one that was requested.
      return card.id === placeId ? { status: 'ready', card } : { status: 'error' };
    },
  );
}

const REJECTED: Record<number, string> = {
  413: 'This photo is larger than 8 MB. Choose a smaller one.',
  415: 'This file type is not supported. Choose a JPEG, PNG or WebP photo.',
  422: 'This photo could not be read. Choose another one.',
};

/** Contract: docs/api/recognition.md. Only status and place_id drive the app. */
export function recognizePhoto(
  apiUrl: string,
  photo: Photo,
  signal: AbortSignal,
): Promise<RecognitionResult> {
  return request<RecognitionResult>(
    `${apiUrl}/recognize`,
    { method: 'POST', body: photoUploadForm(photo) },
    signal,
    RECOGNITION_TIMEOUT_MS,
    async (response) => {
      const message = REJECTED[response.status];
      if (message) return { status: 'rejected', message };
      if (!response.ok) return { status: 'error' };
      const reply = (await response.json()) as { status: string; place_id: string | null };
      if (reply.status === 'unknown') return { status: 'unknown' };
      if (reply.status === 'recognized' && reply.place_id) {
        return { status: 'recognized', placeId: reply.place_id };
      }
      return { status: 'error' };
    },
  );
}

export type GuideTurn = { role: 'user' | 'assistant'; content: string };

export type GuideResult =
  | { status: 'answered'; answer: string; sourceUrl: string; passageId: string }
  | { status: 'no_evidence' }
  | { status: 'error' };

const GUIDE_TIMEOUT_MS = 10_000;

export function askGuide(
  apiUrl: string,
  placeId: string,
  question: string,
  history: GuideTurn[],
  signal: AbortSignal,
): Promise<GuideResult> {
  return request<GuideResult>(
    `${apiUrl}/ask`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ place_id: placeId, question, language: /[А-Яа-яЁё]/.test(question) ? 'ru' : 'en', history: history.slice(-20) }),
    },
    signal,
    GUIDE_TIMEOUT_MS,
    async (response) => {
      if (!response.ok) return { status: 'error' };
      const reply = (await response.json()) as {
        status: string;
        place_id: string;
        answer: string | null;
        source_url: string | null;
        passage_id: string | null;
      };
      if (reply.place_id !== placeId) return { status: 'error' };
      if (reply.status === 'no_evidence') return { status: 'no_evidence' };
      if (reply.status === 'answered' && reply.answer && reply.source_url && reply.passage_id) {
        return { status: 'answered', answer: reply.answer, sourceUrl: reply.source_url, passageId: reply.passage_id };
      }
      return { status: 'error' };
    },
  );
}
