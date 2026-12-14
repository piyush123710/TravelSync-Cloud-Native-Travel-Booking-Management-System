import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { BookingRecord, CustomerRecord, ItineraryLegRecord } from '../types/travel.ts';

interface WorkspaceState {
  bookings: BookingRecord[];
  customers: CustomerRecord[];
  selectedBookingId: string | null;
  selectedLegs: ItineraryLegRecord[];
  loadingBookings: boolean;
  loadingCustomers: boolean;
  loadingLegs: boolean;
  errorMessage: string | null;
}

const initialState: WorkspaceState = {
  bookings: [],
  customers: [],
  selectedBookingId: null,
  selectedLegs: [],
  loadingBookings: false,
  loadingCustomers: false,
  loadingLegs: false,
  errorMessage: null,
};

const workspaceSlice = createSlice({
  name: 'workspace',
  initialState,
  reducers: {
    setBookings(state, action: PayloadAction<BookingRecord[]>) {
      state.bookings = action.payload;
      state.loadingBookings = false;
    },
    setLoadingBookings(state, action: PayloadAction<boolean>) {
      state.loadingBookings = action.payload;
    },
    setCustomers(state, action: PayloadAction<CustomerRecord[]>) {
      state.customers = action.payload;
      state.loadingCustomers = false;
    },
    setLoadingCustomers(state, action: PayloadAction<boolean>) {
      state.loadingCustomers = action.payload;
    },
    setSelectedBookingId(state, action: PayloadAction<string | null>) {
      state.selectedBookingId = action.payload;
    },
    setSelectedLegs(state, action: PayloadAction<ItineraryLegRecord[]>) {
      state.selectedLegs = action.payload;
      state.loadingLegs = false;
    },
    setLoadingLegs(state, action: PayloadAction<boolean>) {
      state.loadingLegs = action.payload;
    },
    setWorkspaceError(state, action: PayloadAction<string | null>) {
      state.errorMessage = action.payload;
      state.loadingBookings = false;
      state.loadingCustomers = false;
      state.loadingLegs = false;
    },
    clearWorkspace(state) {
      state.bookings = [];
      state.customers = [];
      state.selectedBookingId = null;
      state.selectedLegs = [];
      state.errorMessage = null;
    },
  },
});

export const {
  setBookings,
  setLoadingBookings,
  setCustomers,
  setLoadingCustomers,
  setSelectedBookingId,
  setSelectedLegs,
  setLoadingLegs,
  setWorkspaceError,
  clearWorkspace,
} = workspaceSlice.actions;

export default workspaceSlice.reducer;
