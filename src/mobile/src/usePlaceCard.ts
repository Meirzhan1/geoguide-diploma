import { useCallback, useEffect, useRef, useState } from 'react';

import { fetchPlace, type PlaceResult } from './api';

export type CardState = { status: 'idle' } | { status: 'loading' } | PlaceResult;

export function usePlaceCard(apiUrl: string) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [state, setState] = useState<CardState>({ status: 'idle' });
  // The request that owns the screen. Any other response is stale.
  const current = useRef<AbortController | null>(null);

  const select = useCallback(
    async (placeId: string) => {
      current.current?.abort();
      const request = new AbortController();
      current.current = request;
      setSelectedId(placeId);
      setState({ status: 'loading' });

      const result = await fetchPlace(apiUrl, placeId, request.signal);
      if (current.current === request) setState(result);
    },
    [apiUrl],
  );

  const retry = useCallback(() => {
    if (selectedId) void select(selectedId);
  }, [select, selectedId]);

  const cancel = useCallback(() => {
    current.current?.abort();
    current.current = null;
  }, []);

  const clear = useCallback(() => {
    cancel();
    setSelectedId(null);
    setState({ status: 'idle' });
  }, [cancel]);

  useEffect(() => cancel, [cancel]);

  return { selectedId, state, select, retry, clear };
}
