import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser, testFirestoreConnection } from '../lib/firebase.ts';
import { ensureUserProfile, fetchUserBookings, fetchUserCustomers } from '../lib/travelService.ts';
import { useAppDispatch } from '../store/store.ts';
import {
  clearWorkspace,
  setBookings,
  setCustomers,
  setLoadingBookings,
  setLoadingCustomers,
  setWorkspaceError,
} from '../store/workspaceSlice.ts';
import {
  fetchBookingEvents,
  fetchCatalogBookings,
  fetchCatalogStats,
  fetchFeaturedRoutes,
} from '../store/catalogSlice.ts';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  handleSignIn: () => Promise<void>;
  handleSignOut: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside FirebaseProvider');
  return ctx;
}

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadWorkspaceData = useCallback(
    async (currentUser: User) => {
      dispatch(setLoadingBookings(true));
      dispatch(setLoadingCustomers(true));
      dispatch(setWorkspaceError(null));
      try {
        await ensureUserProfile(
          currentUser.uid,
          currentUser.displayName || currentUser.email || 'TravelSync User'
        );
        const [bookings, customers] = await Promise.all([
          fetchUserBookings(currentUser.uid),
          fetchUserCustomers(currentUser.uid),
        ]);
        dispatch(setBookings(bookings));
        dispatch(setCustomers(customers));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to load workspace data.';
        dispatch(setWorkspaceError(message));
      }
    },
    [dispatch]
  );

  useEffect(() => {
    void testFirestoreConnection();
    void dispatch(
      fetchCatalogBookings({
        page: 1,
        pageSize: 15,
        search: '',
        statusFilter: 'All',
        serviceTypeFilter: 'All',
        hubFilter: 'ALL',
        sortBy: 'pnrCode',
        sortDir: 'desc',
      })
    );
    void dispatch(fetchCatalogStats());
    void dispatch(fetchFeaturedRoutes());
    void dispatch(fetchBookingEvents());
  }, [dispatch]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadWorkspaceData(nextUser);
      } else {
        dispatch(clearWorkspace());
      }
    });
    return unsubscribe;
  }, [dispatch, loadWorkspaceData]);

  const handleSignIn = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    await signOutUser();
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (user) {
      await loadWorkspaceData(user);
    }
  }, [user, loadWorkspaceData]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        handleSignIn,
        handleSignOut,
        refreshWorkspace,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
