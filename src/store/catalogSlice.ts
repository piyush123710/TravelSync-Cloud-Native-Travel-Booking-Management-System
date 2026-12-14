import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  BookingEventRecord,
  CatalogQueryResponse,
  CatalogStatsResponse,
  FeaturedRoute,
  SyntheticBookingRecord,
} from '../types/travel.ts';

interface CatalogState {
  items: SyntheticBookingRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  queryTimeMs: number;
  roundTripMs: number;
  search: string;
  statusFilter: string;
  serviceTypeFilter: string;
  hubFilter: string;
  sortBy: string;
  sortDir: 'asc' | 'desc';
  loadingCatalog: boolean;
  stats: CatalogStatsResponse | null;
  loadingStats: boolean;
  featuredRoutes: FeaturedRoute[];
  events: BookingEventRecord[];
  selectedCatalogBooking: SyntheticBookingRecord | null;
  loadingDetail: boolean;
  error: string | null;
}

const initialState: CatalogState = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 15,
  totalPages: 1,
  queryTimeMs: 0,
  roundTripMs: 0,
  search: '',
  statusFilter: 'All',
  serviceTypeFilter: 'All',
  hubFilter: 'ALL',
  sortBy: 'pnrCode',
  sortDir: 'desc',
  loadingCatalog: false,
  stats: null,
  loadingStats: false,
  featuredRoutes: [],
  events: [],
  selectedCatalogBooking: null,
  loadingDetail: false,
  error: null,
};

export const fetchCatalogBookings = createAsyncThunk(
  'catalog/fetchBookings',
  async (params: {
    page: number;
    pageSize: number;
    search: string;
    statusFilter: string;
    serviceTypeFilter: string;
    hubFilter: string;
    sortBy: string;
    sortDir: 'asc' | 'desc';
  }) => {
    const start = performance.now();
    const qs = new URLSearchParams({
      page: String(params.page),
      pageSize: String(params.pageSize),
      search: params.search,
      status: params.statusFilter,
      serviceType: params.serviceTypeFilter,
      hub: params.hubFilter,
      sortBy: params.sortBy,
      sortDir: params.sortDir,
    });
    const res = await fetch(`/api/catalog/bookings?${qs.toString()}`);
    if (!res.ok) throw new Error('Failed to load catalog bookings');
    const data = (await res.json()) as CatalogQueryResponse;
    const roundTripMs = Number((performance.now() - start).toFixed(1));
    return { data, roundTripMs };
  }
);

export const fetchCatalogStats = createAsyncThunk('catalog/fetchStats', async () => {
  const res = await fetch('/api/catalog/stats');
  if (!res.ok) throw new Error('Failed to load catalog analytics');
  return (await res.json()) as CatalogStatsResponse;
});

export const fetchFeaturedRoutes = createAsyncThunk('catalog/fetchFeaturedRoutes', async () => {
  const res = await fetch('/api/routes/featured');
  if (!res.ok) throw new Error('Failed to load featured routes');
  const data = (await res.json()) as { routes: FeaturedRoute[] };
  return data.routes;
});

export const fetchBookingEvents = createAsyncThunk('catalog/fetchEvents', async () => {
  const res = await fetch('/api/events');
  if (!res.ok) throw new Error('Failed to load booking events');
  const data = (await res.json()) as { events: BookingEventRecord[] };
  return data.events;
});

export const fetchCatalogBookingDetail = createAsyncThunk(
  'catalog/fetchDetail',
  async (pnr: string) => {
    const res = await fetch(`/api/catalog/bookings/${encodeURIComponent(pnr)}`);
    if (!res.ok) throw new Error(`Booking ${pnr} not found`);
    return (await res.json()) as SyntheticBookingRecord;
  }
);

export const publishBookingEvent = createAsyncThunk(
  'catalog/publishEvent',
  async (payload: {
    eventType: BookingEventRecord['eventType'];
    pnrCode: string;
    summary: string;
    actor: string;
  }) => {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to publish booking event');
    return (await res.json()) as BookingEventRecord;
  }
);

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {
    setCatalogPage(state, action: PayloadAction<number>) {
      state.page = action.payload;
    },
    setCatalogSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
      state.page = 1;
    },
    setCatalogStatusFilter(state, action: PayloadAction<string>) {
      state.statusFilter = action.payload;
      state.page = 1;
    },
    setCatalogServiceTypeFilter(state, action: PayloadAction<string>) {
      state.serviceTypeFilter = action.payload;
      state.page = 1;
    },
    setCatalogHubFilter(state, action: PayloadAction<string>) {
      state.hubFilter = action.payload;
      state.page = 1;
    },
    setCatalogSort(state, action: PayloadAction<{ sortBy: string; sortDir: 'asc' | 'desc' }>) {
      state.sortBy = action.payload.sortBy;
      state.sortDir = action.payload.sortDir;
      state.page = 1;
    },
    clearSelectedCatalogBooking(state) {
      state.selectedCatalogBooking = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCatalogBookings.pending, (state) => {
        state.loadingCatalog = true;
        state.error = null;
      })
      .addCase(fetchCatalogBookings.fulfilled, (state, action) => {
        state.loadingCatalog = false;
        state.items = action.payload.data.items;
        state.total = action.payload.data.total;
        state.page = action.payload.data.page;
        state.pageSize = action.payload.data.pageSize;
        state.totalPages = action.payload.data.totalPages;
        state.queryTimeMs = action.payload.data.queryTimeMs;
        state.roundTripMs = action.payload.roundTripMs;
      })
      .addCase(fetchCatalogBookings.rejected, (state, action) => {
        state.loadingCatalog = false;
        state.error = action.error.message || 'Catalog load error';
      })
      .addCase(fetchCatalogStats.pending, (state) => {
        state.loadingStats = true;
      })
      .addCase(fetchCatalogStats.fulfilled, (state, action) => {
        state.loadingStats = false;
        state.stats = action.payload;
      })
      .addCase(fetchCatalogStats.rejected, (state) => {
        state.loadingStats = false;
      })
      .addCase(fetchFeaturedRoutes.fulfilled, (state, action) => {
        state.featuredRoutes = action.payload;
      })
      .addCase(fetchBookingEvents.fulfilled, (state, action) => {
        state.events = action.payload;
      })
      .addCase(fetchCatalogBookingDetail.pending, (state) => {
        state.loadingDetail = true;
      })
      .addCase(fetchCatalogBookingDetail.fulfilled, (state, action) => {
        state.loadingDetail = false;
        state.selectedCatalogBooking = action.payload;
      })
      .addCase(fetchCatalogBookingDetail.rejected, (state) => {
        state.loadingDetail = false;
      })
      .addCase(publishBookingEvent.fulfilled, (state, action) => {
        state.events = [action.payload, ...state.events].slice(0, 30);
      });
  },
});

export const {
  setCatalogPage,
  setCatalogSearch,
  setCatalogStatusFilter,
  setCatalogServiceTypeFilter,
  setCatalogHubFilter,
  setCatalogSort,
  clearSelectedCatalogBooking,
} = catalogSlice.actions;

export default catalogSlice.reducer;
