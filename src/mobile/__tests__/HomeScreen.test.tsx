import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { PlaceCard } from '../src/api';
import { normalizeApiUrl } from '../src/config';
import { HomeScreen } from '../src/HomeScreen';
import { PILOT_PLACES } from '../src/places';

const API = 'http://10.0.2.2:8000';
const [CHARYN, KOLSAI] = PILOT_PLACES;

function card(place: { id: string; name: string }): PlaceCard {
  return {
    id: place.id,
    name: `${place.name} card`,
    category: 'lake_system',
    description: `About ${place.name}`,
    coordinates: { latitude: 43.35292, longitude: 79.06817 },
    opening_hours: null,
    facts: [{ text: `${place.name} fact`, source_url: 'https://kazakhstan.travel/en/x' }],
  };
}

const reply = (body: unknown, status = 200) =>
  ({ ok: status < 400, status, json: async () => body }) as Response;

const fetchMock = jest.fn();
const originalFetch = globalThis.fetch;

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = originalFetch;
});

test.each(PILOT_PLACES.map((place) => [place.name, place] as const))(
  'selecting %s requests its UUID and shows the full card',
  async (_name, place) => {
    fetchMock.mockResolvedValue(reply(card(place)));
    await render(<HomeScreen apiUrl={API} />);
    await fireEvent.press(screen.getByText(place.name));

    expect(await screen.findByText(`${place.name} card`)).toBeTruthy();
    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/places/${place.id}`);
    for (const text of [
      'lake system', `About ${place.name}`, 'Hours unavailable', '43.35292, 79.06817',
      `${place.name} fact`, 'Source: kazakhstan.travel',
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  },
);

test('a delayed reply for the first place cannot replace the second card', async () => {
  // Ignores the abort signal on purpose: the screen must be safe even if the network is not.
  const pending: Record<string, (value: Response) => void> = {};
  fetchMock.mockImplementation(
    (url: string) => new Promise<Response>((resolve) => { pending[url] = resolve; }),
  );
  await render(<HomeScreen apiUrl={API} />);
  await fireEvent.press(screen.getByText(CHARYN.name));
  expect(screen.getByText('Loading the place card')).toBeTruthy();
  await fireEvent.press(screen.getByText(KOLSAI.name));

  await act(async () => pending[`${API}/places/${KOLSAI.id}`](reply(card(KOLSAI))));
  await act(async () => pending[`${API}/places/${CHARYN.id}`](reply(card(CHARYN))));

  expect(screen.getByText('Kolsai Lakes card')).toBeTruthy();
  expect(screen.queryByText('Charyn Canyon card')).toBeNull();
});

test('404 shows Place not found', async () => {
  fetchMock.mockResolvedValue(reply({ detail: 'Place not found' }, 404));
  await render(<HomeScreen apiUrl={API} />);
  await fireEvent.press(screen.getByText(CHARYN.name));
  expect(await screen.findByText('Place not found')).toBeTruthy();
});

test('a connection failure offers Retry, which opens the selected card', async () => {
  fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
  fetchMock.mockResolvedValueOnce(reply(card(KOLSAI)));
  await render(<HomeScreen apiUrl={API} />);
  await fireEvent.press(screen.getByText(KOLSAI.name));
  await fireEvent.press(await screen.findByText('Retry'));
  expect(await screen.findByText('Kolsai Lakes card')).toBeTruthy();
  expect(fetchMock.mock.calls[1][0]).toBe(`${API}/places/${KOLSAI.id}`);
});

test('a card with a different ID is not displayed', async () => {
  fetchMock.mockResolvedValue(reply(card(KOLSAI)));
  await render(<HomeScreen apiUrl={API} />);
  await fireEvent.press(screen.getByText(CHARYN.name));
  expect(await screen.findByText('Retry')).toBeTruthy();
});

test('backend URL is trimmed and validated', () => {
  expect(normalizeApiUrl(' http://10.0.2.2:8000/ ')).toBe(API);
  expect(normalizeApiUrl('10.0.2.2:8000')).toBeNull();
  expect(normalizeApiUrl(undefined)).toBeNull();
});
