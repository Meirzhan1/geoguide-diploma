import { useCallback, useEffect, useRef, useState } from 'react';

import { askGuide, type GuideTurn } from './api';
import { PILOT_PLACES } from './places';

export type ChatMessage =
  | { id: number; role: 'user'; text: string }
  | { id: number; role: 'assistant'; kind: 'answer'; text: string; sourceUrl: string }
  | { id: number; role: 'assistant'; kind: 'refusal' };

export type GuideStatus = 'idle' | 'thinking' | 'error';

export function useGuide(apiUrl: string) {
  const [placeId, setPlaceId] = useState<string>(PILOT_PLACES[0].id);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<GuideStatus>('idle');
  const current = useRef<AbortController | null>(null);
  const lastQuestion = useRef<string | null>(null);
  const nextId = useRef(1);

  const cancel = useCallback(() => {
    current.current?.abort();
    current.current = null;
  }, []);

  const history = (items: ChatMessage[]): GuideTurn[] =>
    items.map((item) =>
      item.role === 'user'
        ? { role: 'user', content: item.text }
        : { role: 'assistant', content: item.kind === 'answer' ? item.text : '' },
    );

  const send = useCallback(
    async (question: string, previous: ChatMessage[]) => {
      cancel();
      const request = new AbortController();
      current.current = request;
      lastQuestion.current = question;
      setStatus('thinking');
      const result = await askGuide(apiUrl, placeId, question, history(previous), request.signal);
      if (current.current !== request) return;
      current.current = null;
      if (result.status === 'error') {
        setStatus('error');
        return;
      }
      const id = nextId.current++;
      setMessages((items) => [
        ...items,
        result.status === 'answered'
          ? { id, role: 'assistant', kind: 'answer', text: result.answer, sourceUrl: result.sourceUrl }
          : { id, role: 'assistant', kind: 'refusal' },
      ]);
      setStatus('idle');
    },
    [apiUrl, cancel, placeId],
  );

  const ask = useCallback(
    (text: string) => {
      const question = text.trim();
      if (!question || status === 'thinking') return;
      const message: ChatMessage = { id: nextId.current++, role: 'user', text: question };
      const previous = messages;
      setMessages([...previous, message]);
      void send(question, previous);
    },
    [messages, send, status],
  );

  const retry = useCallback(() => {
    if (lastQuestion.current) void send(lastQuestion.current, messages.slice(0, -1));
  }, [messages, send]);

  const choosePlace = useCallback(
    (id: string) => {
      cancel();
      lastQuestion.current = null;
      setPlaceId(id);
      setMessages([]);
      setStatus('idle');
    },
    [cancel],
  );

  useEffect(() => cancel, [cancel]);

  return { placeId, messages, status, ask, retry, choosePlace };
}
