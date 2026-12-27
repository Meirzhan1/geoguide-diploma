import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { File } from 'expo-file-system';
import { launchImageLibraryAsync } from 'expo-image-picker';

import { HomeScreen } from '../src/HomeScreen';
import { PILOT_PLACES } from '../src/places';

jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-file-system', () => ({ File: jest.fn() }));

const API = 'http://10.0.2.2:8000';
const [CHARYN, KOLSAI, KAINDY] = PILOT_PLACES;

const picker = launchImageLibraryAsync as jest.Mock;
const fetchMock = jest.fn();
const originalFetch = globalThis.fetch;

const reply = (body: unknown, status = 200) =>
  ({ ok: status < 400, status, json: async () => body }) as Response;
const matched = (place: { id: string }) =>
  reply({ status: 'recognized', place_id: place.id, similarity: 0.9, margin: 0.1 });
const unknown = () => reply({ status: 'unknown', place_id: null, similarity: 0.5, margin: 0.01 });
const card = (place: { id: string; name: string }) =>
  reply({
    id: place.id,
    name: `${place.name} card`,
    category: 'lake',
    description: 'Description',
    coordinates: { latitude: 43, longitude: 79 },
    opening_hours: null,
    facts: [],
  });

const picks = (uri: string) => picker.mockResolvedValueOnce({ canceled: false, assets: [{ uri }] });
const press = (label: string) => fireEvent.press(screen.getByText(label));
const uploads = () => fetchMock.mock.calls.filter(([url]) => url === `${API}/recognize`);
const cardRequests = () => fetchMock.mock.calls.filter(([url]) => url.includes('/places/'));

beforeEach(() => {
  picker.mockReset();
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = originalFetch;
});

test('a match is confirmed before its exact UUID opens the card', async () => {
  picks('file:///kaindy.jpg');
  fetchMock.mockResolvedValueOnce(matched(KAINDY)).mockResolvedValueOnce(card(KAINDY));
  await render(<HomeScreen apiUrl={API} />);
  await press('Choose a photo');

  expect(await screen.findByText('Is this Lake Kaindy?')).toBeTruthy();
  const [, init] = uploads()[0];
  expect(init.method).toBe('POST');
  expect(init.body.has('file')).toBe(true);
  expect(File).toHaveBeenCalledWith('file:///kaindy.jpg');
  expect(cardRequests()).toHaveLength(0);

  await press('Yes, open the card');
  expect(await screen.findByText('Lake Kaindy card')).toBeTruthy();
  expect(cardRequests().map(([url]) => url)).toEqual([`${API}/places/${KAINDY.id}`]);
});

test('an unknown photo offers another one and opens no card', async () => {
  picks('file:///other.jpg');
  fetchMock.mockResolvedValueOnce(unknown());
  await render(<HomeScreen apiUrl={API} />);
  await press('Choose a photo');

  expect(await screen.findByText(/could not be identified/)).toBeTruthy();
  expect(screen.getByText('Choose another photo')).toBeTruthy();
  expect(screen.queryByText('Yes, open the card')).toBeNull();
  expect(cardRequests()).toHaveLength(0);
});

test('a new photo closes the card that was open', async () => {
  fetchMock.mockResolvedValueOnce(card(CHARYN)).mockResolvedValueOnce(unknown());
  picks('file:///other.jpg');
  await render(<HomeScreen apiUrl={API} />);
  await press('Charyn Canyon');
  expect(await screen.findByText('Charyn Canyon card')).toBeTruthy();
  await press('Choose a photo');
  expect(await screen.findByText(/could not be identified/)).toBeTruthy();
  expect(screen.queryByText('Charyn Canyon card')).toBeNull();
});

test('a connection failure offers Retry, which sends the same photo again', async () => {
  picks('file:///kolsai.jpg');
  fetchMock
    .mockRejectedValueOnce(new TypeError('Network request failed'))
    .mockResolvedValueOnce(matched(KOLSAI));
  await render(<HomeScreen apiUrl={API} />);
  await press('Choose a photo');
  await fireEvent.press(await screen.findByText('Retry'));

  expect(await screen.findByText('Is this Kolsai Lakes?')).toBeTruthy();
  expect(uploads()).toHaveLength(2);
  expect(picker).toHaveBeenCalledTimes(1);
});

test('loading is shown and the pending photo cannot be submitted twice', async () => {
  let finish: (value: Response) => void = () => undefined;
  picks('file:///kolsai.jpg');
  fetchMock.mockImplementation(() => new Promise<Response>((resolve) => { finish = resolve; }));
  await render(<HomeScreen apiUrl={API} />);
  await press('Choose a photo');

  expect(await screen.findByText('Looking for this place')).toBeTruthy();
  expect(screen.queryByText('Retry')).toBeNull();
  expect(uploads()).toHaveLength(1);
  await act(async () => finish(unknown()));
});

test('two quick taps open one picker', async () => {
  picker.mockImplementation(() => new Promise(() => undefined));
  await render(<HomeScreen apiUrl={API} />);
  await press('Choose a photo');
  await press('Choose a photo');
  expect(picker).toHaveBeenCalledTimes(1);
});

test('a late reply for the first photo cannot replace the second result', async () => {
  // Ignores the abort signal on purpose: the screen must be safe even if the network is not.
  const pending: ((value: Response) => void)[] = [];
  fetchMock.mockImplementation(() => new Promise<Response>((resolve) => pending.push(resolve)));
  picks('file:///first.jpg');
  picks('file:///second.jpg');
  await render(<HomeScreen apiUrl={API} />);
  await press('Choose a photo');
  await press('Choose another photo');

  await act(async () => pending[1](matched(KOLSAI)));
  await act(async () => pending[0](matched(CHARYN)));
  expect(screen.getByText('Is this Kolsai Lakes?')).toBeTruthy();
  expect(screen.queryByText('Is this Charyn Canyon?')).toBeNull();
});

test('choosing a place from the list cancels a pending photo', async () => {
  const pending: ((value: Response) => void)[] = [];
  fetchMock.mockImplementation((url: string) =>
    url.endsWith('/recognize')
      ? new Promise<Response>((resolve) => pending.push(resolve))
      : Promise.resolve(card(CHARYN)),
  );
  picks('file:///kolsai.jpg');
  await render(<HomeScreen apiUrl={API} />);
  await press('Choose a photo');
  await press('Charyn Canyon');
  await act(async () => pending[0](matched(KOLSAI)));
  expect(await screen.findByText('Charyn Canyon card')).toBeTruthy();
  expect(screen.queryByText('Is this Kolsai Lakes?')).toBeNull();
});

test.each([
  [413, /larger than 8 MB/],
  [415, /not supported/],
  [422, /could not be read/],
])('HTTP %i asks for another photo without Retry', async (status, message) => {
  picks('file:///bad.jpg');
  fetchMock.mockResolvedValueOnce(reply({ detail: 'x' }, status));
  await render(<HomeScreen apiUrl={API} />);
  await press('Choose a photo');
  expect(await screen.findByText(message)).toBeTruthy();
  expect(screen.getByText('Choose another photo')).toBeTruthy();
  expect(screen.queryByText('Retry')).toBeNull();
});

test('cancelling the picker changes nothing', async () => {
  picker.mockResolvedValueOnce({ canceled: true, assets: null });
  await render(<HomeScreen apiUrl={API} />);
  await press('Choose a photo');
  expect(screen.getByText('Choose a photo')).toBeTruthy();
  expect(fetchMock).not.toHaveBeenCalled();
});

test('a UUID outside the pilot list is not offered', async () => {
  picks('file:///x.jpg');
  fetchMock.mockResolvedValueOnce(matched({ id: '00000000-0000-0000-0000-000000000000' }));
  await render(<HomeScreen apiUrl={API} />);
  await press('Choose a photo');
  expect(await screen.findByText('Retry')).toBeTruthy();
});
