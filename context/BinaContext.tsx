"use client";
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { REFERENCE_POINT, haversineKm } from '../lib/geo';
import type { ListingDTO, NewListingInput } from '../lib/types';
import { useAuth } from './AuthContext';

export type Listing = ListingDTO & { distance: number };
export type { NewListingInput };

interface BinaContextType {
  listings: Listing[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addListing: (input: NewListingInput) => Promise<void>;
  bookListing: (id: number) => Promise<void>;
  completeListing: (id: number) => Promise<void>;
  cancelBooking: (id: number) => Promise<void>;
  deleteListing: (id: number) => Promise<void>;
}

const message = (e: unknown) => (e instanceof Error ? e.message : 'Erreur inconnue');

// Petit utilitaire : appelle l'API et transforme les erreurs en exceptions lisibles
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    cache: 'no-store',
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? `Erreur serveur (${res.status})`);
  return data as T;
}

const withDistance = (l: ListingDTO): Listing => ({
  ...l,
  distance: Number(haversineKm(REFERENCE_POINT, [l.lat, l.lng]).toFixed(1)),
});

const BinaContext = createContext<BinaContextType | undefined>(undefined);

export function BinaProvider({ children }: { children: React.ReactNode }) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api<ListingDTO[]>('/api/listings');
      setListings(data.map(withDistance));
      setError(null);
    } catch (e) {
      setError(message(e));
    } finally {
      setLoading(false);
    }
  }, []);
  const { user } = useAuth();
  useEffect(() => {
    refresh();
  }, [refresh, user?.id]);

  // Publication : l'erreur remonte au formulaire pour être affichée
  const addListing = async (input: NewListingInput) => {
    await api('/api/listings', { method: 'POST', body: JSON.stringify(input) });
    await refresh();
  };

  // Actions : on recharge toujours la liste pour afficher l'état réel de la base
  const runAction = async (request: () => Promise<unknown>) => {
    let actionError: string | null = null;
    try {
      await request();
    } catch (e) {
      actionError = message(e);
    }
    await refresh();
    if (actionError) setError(actionError);
  };

  const patch = (id: number, action: 'book' | 'complete' | 'cancel') =>
    runAction(() => api(`/api/listings/${id}`, { method: 'PATCH', body: JSON.stringify({ action }) }));

  const value: BinaContextType = {
    listings,
    loading,
    error,
    refresh,
    addListing,
    bookListing: (id) => patch(id, 'book'),
    completeListing: (id) => patch(id, 'complete'),
    cancelBooking: (id) => patch(id, 'cancel'),
    deleteListing: (id) => runAction(() => api(`/api/listings/${id}`, { method: 'DELETE' })),
  };

  return <BinaContext.Provider value={value}>{children}</BinaContext.Provider>;
}

export function useBina() {
  const context = useContext(BinaContext);
  if (!context) throw new Error('useBina must be used within a BinaProvider');
  return context;
}