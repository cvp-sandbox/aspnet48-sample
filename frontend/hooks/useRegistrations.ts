'use client';

import { useState, useEffect, useCallback } from 'react';
import { Registration } from '@/types';
import { registrationsApi } from '@/lib/api';

export function useMyRegistrations() {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRegistrations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await registrationsApi.myRegistrations();
      setRegistrations(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const refresh = useCallback(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  return { registrations, loading, error, refresh };
}

export function useRegistration(eventId: string) {
  const [isRegistered, setIsRegistered] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const checkRegistration = useCallback(async () => {
    if (!eventId) return;

    try {
      setChecking(true);
      const response = await registrationsApi.myRegistrations();
      const registered = response.items.some((reg) => reg.eventId === eventId);
      setIsRegistered(registered);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setChecking(false);
    }
  }, [eventId]);

  useEffect(() => {
    checkRegistration();
  }, [checkRegistration]);

  const register = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      await registrationsApi.register(eventId);
      setIsRegistered(true);
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  const cancel = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      await registrationsApi.cancel(eventId);
      setIsRegistered(false);
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  return {
    isRegistered,
    loading,
    checking,
    error,
    register,
    cancel,
    refresh: checkRegistration,
  };
}
