import { render, screen } from '@testing-library/react-native';

import { normalizeApiUrl } from '../src/config';
import { HomeScreen } from '../src/HomeScreen';

const API = 'http://10.0.2.2:8000';

test('the first screen shows the app name and the configured server', async () => {
  await render(<HomeScreen apiUrl={API} />);
  expect(screen.getByText('GeoGuide')).toBeTruthy();
  expect(screen.getByText(`Server: ${API}`)).toBeTruthy();
});

test('backend URL is trimmed and validated', () => {
  expect(normalizeApiUrl(' http://10.0.2.2:8000/ ')).toBe(API);
  expect(normalizeApiUrl('10.0.2.2:8000')).toBeNull();
  expect(normalizeApiUrl(undefined)).toBeNull();
});
