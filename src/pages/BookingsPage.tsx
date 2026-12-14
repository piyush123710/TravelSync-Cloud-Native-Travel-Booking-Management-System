import { useEffect, useState } from 'react';
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Loader2,
  FolderPlus,
} from 'lucide-react';
import { useAuth } from '../components/FirebaseProvider.tsx';
import { useAppDispatch, useAppSelector } from '../store/store.ts';
import {
  fetchCatalogBookingDetail,
  fetchCatalogBookings,
  setCatalogHubFilter,
  setCatalogPage,
  setCatalogSearch,
  setCatalogServiceTypeFilter,
  setCatalogSort,
  setCatalogStatusFilter,
} from '../store/catalogSlice.ts';
import { seedSampleWorkspace } from '../lib/travelService.ts';
import { StatusLabel } from '../components/StatusLabel.tsx';
import { CurrencyAmount } from '../components/CurrencyAmount.tsx';
import type { BookingRecord, SyntheticBookingRecord } from '../types/travel.ts';

interface BookingsPageProps {
  onInspectWorkspaceBooking: (booking: BookingRecord) => void;
  onInspectCatalogBooking: (booking: SyntheticBookingRecord) => void;
  onOpenNewBooking: () => void;
}

const STATUS_OPTIONS = ['All', 'Confirmed', 'Checked In', 'Pending', 'Completed', 'Cancelled'];
const SERVICE_OPTIONS = ['All', 'Flight', 'Hotel', 'Rail', 'Car Rental', 'Package'];
const HUB_OPTIONS = ['ALL', 'JFK', 'LHR', 'HND', 'ZRH', 'SIN', 'CDG', 'FRA', 'SFO', 'DXB', 'SYD'];

export function BookingsPage({
  onInspectWorkspaceBooking,
  onInspectCatalogBooking,
  onOpenNewBooking,
}: BookingsPageProps) {
  const { user, handleSignIn, refreshWorkspace } = useAuth();
  const dispatch = useAppDispatch();

  const { bookings, loadingBookings, errorMessage } = useAppSelector((s) => s.workspace);
  const catalog = useAppSelector((s) => s.catalog);

  const [activeTab, setActiveTab] = useState<'workspace' | 'archive'>(
    user ? 'workspace' : 'archive'
  );
  const [workspaceSearch, setWorkspaceSearch] = useState('');
  const [workspaceStatus, setWorkspaceStatus] = useState('All');
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (activeTab === 'archive') {
      void dispatch(
        fetchCatalogBookings({
          page: catalog.page,
          pageSize: catalog.pageSize,
          search: catalog.search,
          statusFilter: catalog.statusFilter,
          serviceTypeFilter: catalog.serviceTypeFilter,
          hubFilter: catalog.hubFilter,
          sortBy: catalog.sortBy,
          sortDir: catalog.sortDir,
        })
      );
    }
  }, [
    activeTab,
    catalog.page,
    catalog.pageSize,
    catalog.search,
    catalog.statusFilter,
    catalog.serviceTypeFilter,
    catalog.hubFilter,
    catalog.sortBy,
    catalog.sortDir,
    dispatch,
  ]);

  const filteredWorkspace = bookings.filter((b) => {
    if (workspaceStatus !== 'All' && b.status !== workspaceStatus) return false;
    if (workspaceSearch.trim()) {
      const q = workspaceSearch.toLowerCase();
      return (
        b.pnrCode.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.originCode.toLowerCase().includes(q) ||
        b.destinationCode.toLowerCase().includes(q) ||
        b.carrierOrProperty.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSortArchive = (field: string) => {
    const nextDir =
      catalog.sortBy === field && catalog.sortDir === 'desc' ? 'asc' : 'desc';
    dispatch(setCatalogSort({ sortBy: field, sortDir: nextDir }));
  };

  const handleInspectArchiveRow = async (pnr: string) => {
    const action = await dispatch(fetchCatalogBookingDetail(pnr));
    if (fetchCatalogBookingDetail.fulfilled.match(action)) {
      onInspectCatalogBooking(action.payload);
    }
  };

  const handleLoadSample = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedSampleWorkspace(
        user.uid,
        user.email || 'traveler@example.com',
        user.displayName || 'Elena Vance'
      );
      await refreshWorkspace();
    } finally {
      setSeeding(false);
    }
  };

  const exportCsvUrl = `/api/catalog/export.csv?search=${encodeURIComponent(
    catalog.search
  )}&status=${encodeURIComponent(catalog.statusFilter)}&serviceType=${encodeURIComponent(
    catalog.serviceTypeFilter
  )}&hub=${encodeURIComponent(catalog.hubFilter)}`;

  return (
    <div className="space-y-6">
      {/* Header Controls & Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTab('workspace')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'workspace'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Workspace ({bookings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('archive')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'archive'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Global Archive (15,480)
          </button>
        </div>

        {activeTab === 'archive' && (
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {catalog.total.toLocaleString()} matches · {catalog.queryTimeMs} ms server
            </span>
            <a
              href={exportCsvUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </a>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="p-4 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl">
          {errorMessage}
        </div>
      )}

      {activeTab === 'workspace' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={workspaceSearch}
                onChange={(e) => setWorkspaceSearch(e.target.value)}
                placeholder="Search PNR, traveler, route, carrier..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_OPTIONS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setWorkspaceStatus(st)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    workspaceStatus === st
                      ? 'bg-sky-700 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {!user ? (
            <div className="p-10 text-center">
              <h2 className="text-base font-semibold text-slate-900 mb-1.5">
                Sign in to access your Firestore Workspace
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto mb-5">
                Your workspace stores live reservations and multi-leg itineraries synced to your
                account. You can also explore 15,480 reservations in the Global Archive tab.
              </p>
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="px-4 py-2 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg"
              >
                Sign In with Google
              </button>
            </div>
          ) : loadingBookings ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : filteredWorkspace.length === 0 ? (
            <div className="p-10 text-center">
              <h2 className="text-base font-semibold text-slate-900 mb-1.5">
                {bookings.length === 0
                  ? 'No reservations in your workspace'
                  : 'No bookings match your current filter'}
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto mb-5">
                {bookings.length === 0
                  ? 'Create a new reservation or load sample multi-leg trips to start managing itineraries.'
                  : 'Try clearing your search query or selecting All statuses.'}
              </p>
              {bookings.length === 0 && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={onOpenNewBooking}
                    className="px-4 py-2 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg"
                  >
                    Create First Booking
                  </button>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleLoadSample()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg"
                  >
                    {seeding ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FolderPlus className="w-4 h-4 text-sky-700" />
                    )}
                    Load Sample Workspace
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">PNR</th>
                    <th className="py-3 px-4">Traveler</th>
                    <th className="py-3 px-4">Service & Carrier</th>
                    <th className="py-3 px-4">Corridor</th>
                    <th className="py-3 px-4">Dates</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Fare</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredWorkspace.map((bk) => (
                    <tr
                      key={bk.id}
                      onClick={() => onInspectWorkspaceBooking(bk)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-6 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {bk.pnrCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{bk.customerName}</div>
                        <div className="text-xs text-slate-500">{bk.customerEmail}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-900">{bk.carrierOrProperty}</div>
                        <div className="text-xs text-slate-500">
                          {bk.serviceType} · {bk.cabinOrTier}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {bk.originCode} → {bk.destinationCode}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {bk.departureDate}
                      </td>
                      <td className="py-3 px-4">
                        <StatusLabel status={bk.status} />
                      </td>
                      <td className="py-3 px-6 text-right">
                        <CurrencyAmount
                          amountCents={bk.totalAmountCents}
                          currency={bk.currency}
                          className="text-xs font-semibold text-slate-900"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Global 15,480-Record Synthetic Archive */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 sm:px-6 border-b border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative md:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={catalog.search}
                onChange={(e) => dispatch(setCatalogSearch(e.target.value))}
                placeholder="Filter 15,480 records by PNR, traveler, city, or carrier..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 md:col-span-2">
              <select
                aria-label="Filter by status"
                value={catalog.statusFilter}
                onChange={(e) => dispatch(setCatalogStatusFilter(e.target.value))}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    Status: {st}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="Filter by service type"
                  value={catalog.serviceTypeFilter}
                  onChange={(e) => dispatch(setCatalogServiceTypeFilter(e.target.value))}
                  className="px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  {SERVICE_OPTIONS.map((sv) => (
                    <option key={sv} value={sv}>
                      {sv === 'All' ? 'All Types' : sv}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by airport hub"
                  value={catalog.hubFilter}
                  onChange={(e) => dispatch(setCatalogHubFilter(e.target.value))}
                  className="px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono"
                >
                  {HUB_OPTIONS.map((hb) => (
                    <option key={hb} value={hb}>
                      {hb === 'ALL' ? 'All Hubs' : hb}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {catalog.loadingCatalog ? (
            <div className="p-6 space-y-2.5">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="h-10 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : catalog.items.length === 0 ? (
            <div className="p-10 text-center">
              <h2 className="text-base font-semibold text-slate-900 mb-1">
                No matching archive records
              </h2>
              <p className="text-sm text-slate-600 mb-4">
                Adjust your search query, status, or hub filter to inspect matching reservations.
              </p>
              <button
                type="button"
                onClick={() => {
                  dispatch(setCatalogSearch(''));
                  dispatch(setCatalogStatusFilter('All'));
                  dispatch(setCatalogServiceTypeFilter('All'));
                  dispatch(setCatalogHubFilter('ALL'));
                }}
                className="px-4 py-2 text-xs font-medium text-sky-700 border border-sky-200 hover:bg-sky-50 rounded-lg"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">
                      <button
                        type="button"
                        onClick={() => handleSortArchive('pnrCode')}
                        className="inline-flex items-center gap-1 hover:text-slate-900"
                      >
                        PNR
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleSortArchive('customerName')}
                        className="inline-flex items-center gap-1 hover:text-slate-900"
                      >
                        Traveler
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Service & Carrier</th>
                    <th className="py-3 px-4">Corridor</th>
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleSortArchive('departureDate')}
                        className="inline-flex items-center gap-1 hover:text-slate-900"
                      >
                        Departure
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleSortArchive('totalAmountCents')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 ml-auto"
                      >
                        Fare
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {catalog.items.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => void handleInspectArchiveRow(item.pnrCode)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-6 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {item.pnrCode}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{item.customerName}</div>
                        <div className="text-xs text-slate-500">
                          {item.loyaltyTier} · {item.passengers} pax
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="text-slate-900">{item.carrierOrProperty}</div>
                        <div className="text-xs text-slate-500">
                          {item.serviceType} · {item.legCount} {item.legCount === 1 ? 'leg' : 'legs'}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {item.originCode} → {item.destinationCode}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {item.departureDate}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusLabel status={item.status} />
                      </td>
                      <td className="py-2.5 px-6 text-right">
                        <CurrencyAmount
                          amountCents={item.totalAmountCents}
                          currency={item.currency}
                          className="text-xs font-semibold text-slate-900"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          <div className="px-6 py-3.5 border-t border-slate-200 flex items-center justify-between gap-4 text-xs text-slate-600">
            <div className="font-mono tabular-nums">
              Page {catalog.page} of {catalog.totalPages.toLocaleString()}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={catalog.page <= 1}
                onClick={() => dispatch(setCatalogPage(catalog.page - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>
              <button
                type="button"
                disabled={catalog.page >= catalog.totalPages}
                onClick={() => dispatch(setCatalogPage(catalog.page + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
