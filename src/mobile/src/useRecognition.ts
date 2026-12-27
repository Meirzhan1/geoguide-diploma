import { useCallback, useEffect, useRef, useState } from 'react';

import { recognizePhoto } from './api';
import { pickPhoto, type Photo } from './photo';
import { PILOT_PLACES, type PilotPlace } from './places';

export type RecognitionState =
  | { status: 'idle' }
  | { status: 'picker_error' }
  | { status: 'uploading'; photo: Photo }
  | { status: 'recognized'; photo: Photo; place: PilotPlace }
  | { status: 'unknown'; photo: Photo }
  | { status: 'rejected'; photo: Photo; message: string }
  | { status: 'error'; photo: Photo };

export function useRecognition(apiUrl: string, onNewPhoto: () => void) {
  const [state, setState] = useState<RecognitionState>({ status: 'idle' });
  // The upload that owns the screen, or null when none is running.
  const current = useRef<AbortController | null>(null);
  const pickerOpen = useRef(false);

  const cancelUpload = useCallback(() => {
    current.current?.abort();
    current.current = null;
  }, []);

  const upload = useCallback(
    async (photo: Photo) => {
      cancelUpload();
      const request = new AbortController();
      current.current = request;
      setState({ status: 'uploading', photo });

      const result = await recognizePhoto(apiUrl, photo, request.signal);
      if (current.current !== request) return; // A newer photo or a manual choice took over.
      current.current = null;

      if (result.status === 'recognized') {
        const place = PILOT_PLACES.find((item) => item.id === result.placeId);
        setState(place ? { status: 'recognized', photo, place } : { status: 'error', photo });
      } else {
        setState({ ...result, photo });
      }
    },
    [apiUrl, cancelUpload],
  );

  const choosePhoto = useCallback(async () => {
    if (pickerOpen.current) return;
    pickerOpen.current = true;
    try {
      const photo = await pickPhoto();
      if (!photo) return; // Cancelled: keep what is on the screen.
      onNewPhoto();
      void upload(photo);
    } catch {
      cancelUpload();
      setState({ status: 'picker_error' });
    } finally {
      pickerOpen.current = false;
    }
  }, [cancelUpload, onNewPhoto, upload]);

  const retry = useCallback(() => {
    if (state.status === 'error' && !current.current) void upload(state.photo);
  }, [state, upload]);

  const reset = useCallback(() => {
    cancelUpload();
    setState({ status: 'idle' });
  }, [cancelUpload]);

  useEffect(() => cancelUpload, [cancelUpload]);

  return { state, choosePhoto, retry, reset };
}
