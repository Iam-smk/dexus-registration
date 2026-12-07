import { useEffect, useState, useCallback } from 'react';
import { fetchEvents, fetchPaymentSettings } from '../firebase/firestore';
import { DEFAULT_PAYMENT_SETTINGS } from '../data/symposiumData';

let cachedEvents = null;
let cachedPaymentSettings = null;

export function invalidateEventsCache() {
  cachedEvents = null;
}

export function invalidateSettingsCache() {
  cachedPaymentSettings = null;
}

export function useEvents() {
  const [events, setEvents] = useState(cachedEvents || []);
  const [loading, setLoading] = useState(!cachedEvents);
  const [error, setError] = useState('');

  const reload = useCallback(async (force = false) => {
    if (!force && cachedEvents) {
      setEvents(cachedEvents);
      setLoading(false);
      return cachedEvents;
    }
    setLoading(true);
    setError('');
    try {
      const list = await fetchEvents();
      cachedEvents = list;
      setEvents(list);
      return list;
    } catch (err) {
      setError(err.message || 'Failed to load events from Firestore.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { events, loading, error, reload };
}

export function usePaymentSettings() {
  const [settings, setSettings] = useState(cachedPaymentSettings || DEFAULT_PAYMENT_SETTINGS);
  const [loading, setLoading] = useState(!cachedPaymentSettings);

  const reload = useCallback(async (force = false) => {
    if (!force && cachedPaymentSettings) {
      setSettings(cachedPaymentSettings);
      setLoading(false);
      return cachedPaymentSettings;
    }
    setLoading(true);
    try {
      const data = await fetchPaymentSettings();
      cachedPaymentSettings = data;
      setSettings(data);
      return data;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { settings, loading, reload };
}
