'use client';

import { useState, useEffect, useCallback } from 'react';
import { Event } from '@/types';
import { eventsApi } from '@/lib/api';

export function useEvents() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nextToken, setNextToken] = useState<string | undefined>();
  const [hasMore, setHasMore] = useState(true);

  const loadEvents = useCallback(async (token?: string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await eventsApi.list({ limit: 20, nextToken: token });

      if (token) {
        setEvents((prev) => [...prev, ...response.items]);
      } else {
        setEvents(response.items);
      }

      setNextToken(response.nextToken);
      setHasMore(!!response.nextToken);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const loadMore = useCallback(() => {
    if (nextToken && !loading) {
      loadEvents(nextToken);
    }
  }, [nextToken, loading, loadEvents]);

  const refresh = useCallback(() => {
    loadEvents();
  }, [loadEvents]);

  return { events, loading, error, hasMore, loadMore, refresh };
}

export function useEvent(eventId: string) {
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvent = useCallback(async () => {
    if (!eventId) return;

    try {
      setLoading(true);
      setError(null);
      const data = await eventsApi.get(eventId);
      setEvent(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const refresh = useCallback(() => {
    loadEvent();
  }, [loadEvent]);

  return { event, loading, error, refresh };
}

export function useMyEvents() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMyEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await eventsApi.myEvents();
      setEvents(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMyEvents();
  }, [loadMyEvents]);

  const refresh = useCallback(() => {
    loadMyEvents();
  }, [loadMyEvents]);

  return { events, loading, error, refresh };
}
