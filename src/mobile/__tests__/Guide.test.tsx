import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { GuideScreen } from '../src/GuideScreen';
import { PILOT_PLACES } from '../src/places';

const API = 'http://10.0.2.2:8000';
const [CHARYN, KOLSAI] = PILOT_PLACES;

const reply = (body: unknown, status = 200) =>
  ({ ok: status < 400, status, json: async () => body }) as Response;

const answered = (placeId: string, text: string) => ({
  status: 'answered',
  place_id: placeId,
  topic: 'history',
  answer: text,
  passage_id: 'c1054d9c-d0ac-525d-98c3-a53b38ae4fe7',
  source_url: 'https://www.gov.kz/article/7442?lang=en',
});

const fetchMock = jest.fn();
const originalFetch = globalThis.fetch;

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = originalFetch;
});

test('an answer shows its text and source for the selected place', async () => {
  fetchMock.mockResolvedValue(reply(answered(CHARYN.id, 'Charyn is 12 million years old.')));
  await render(<GuideScreen apiUrl={API} />);
  await fireEvent.press(screen.getByText('History of this place'));

  expect(await screen.findByText('Charyn is 12 million years old.')).toBeTruthy();
  expect(screen.getByText('Source: gov.kz')).toBeTruthy();
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe(`${API}/ask`);
  expect(JSON.parse(init.body)).toMatchObject({ place_id: CHARYN.id, question: 'History of this place' });
});

test('no_evidence shows a refusal instead of a guess', async () => {
  fetchMock.mockResolvedValue(reply({ status: 'no_evidence', place_id: CHARYN.id, answer: null, source_url: null, passage_id: null }));
  await render(<GuideScreen apiUrl={API} />);
  await fireEvent.changeText(screen.getByLabelText('Question for the guide'), 'What is the ticket price?');
  await fireEvent.press(screen.getByLabelText('Send question'));

  expect(await screen.findByText(/will not guess/)).toBeTruthy();
});

test('a connection failure offers Retry, which sends the same question again', async () => {
  fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
  fetchMock.mockResolvedValueOnce(reply(answered(CHARYN.id, 'It lies 195 km east of Almaty.')));
  await render(<GuideScreen apiUrl={API} />);
  await fireEvent.press(screen.getByText('Where is it?'));
  await fireEvent.press(await screen.findByText('Retry'));

  expect(await screen.findByText('It lies 195 km east of Almaty.')).toBeTruthy();
  expect(JSON.parse(fetchMock.mock.calls[1][1].body).question).toBe('Where is it?');
});

test('a late reply for the previous place is discarded after switching places', async () => {
  let resolveCharyn: (value: Response) => void = () => undefined;
  fetchMock.mockImplementation(() => new Promise<Response>((resolve) => { resolveCharyn = resolve; }));
  await render(<GuideScreen apiUrl={API} />);
  await fireEvent.press(screen.getByText('History of this place'));
  await fireEvent.press(screen.getByText(KOLSAI.name));

  await act(async () => resolveCharyn(reply(answered(CHARYN.id, 'Old Charyn answer'))));
  expect(screen.queryByText('Old Charyn answer')).toBeNull();
  expect(screen.getByText(/Ask me about Kolsai Lakes/)).toBeTruthy();
});
