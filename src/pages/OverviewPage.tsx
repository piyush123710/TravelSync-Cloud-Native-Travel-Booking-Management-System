import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Loader2, FolderPlus } from 'lucide-react';
import { useAuth } from '../components/FirebaseProvider.tsx';
import { useAppSelector } from '../store/store.ts';
import { seedSampleWorkspace } from '../lib/travelService.ts';
import { DestinationCard } from '../components/DestinationCard.tsx';
import { StatusLabel } from '../components/StatusLabel.tsx';
import { CurrencyAmount } from '../components/CurrencyAmount.tsx';
import type { BookingRecord, FeaturedRoute } from '../types/travel.ts';

interface OverviewPageProps {
  onSelectRoute: (route: FeaturedRoute) => void;
  onInspectWorkspaceBooking: (booking: BookingRecord) => void;
  onOpenNewBooking: () => void;
}

export function OverviewPage({
  onSelectRoute,
  onInspectWorkspaceBooking,
  onOpenNewBooking,
}: OverviewPageProps) {
  const { user, handleSignIn, refreshWorkspace } = useAuth();
  const { bookings, loadingBookings } = useAppSelector((s) => s.workspace);
  const { stats, featuredRoutes, events, roundTripMs } = useAppSelector((s) => s.catalog);
  const [seeding, setSeeding] = useState(false);

  const activeWorkspaceBookings = bookings.filter(
    (b) => b.status !== 'Cancelled' && b.status !== 'Completed'
  );
  const workspaceVolumeCents = bookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((sum, b) => sum + b.totalAmountCents, 0);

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

  return (
    <div className="space-y-8">
      {/* 4-Column Executive KPI Strip */}
      <section aria-label="Key Metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500 mb-1">Archive Reservations</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
            {stats ? stats.totalBookings.toLocaleString() : '15,480'}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            {stats ? `${stats.confirmedCount.toLocaleString()} confirmed` : 'Indexed global catalog'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500 mb-1">Total Catalog Volume</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
            {stats ? `$${(stats.totalVolumeUsd / 1_000_000).toFixed(2)}M` : '—'}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            {stats ? `Avg $${stats.avgBookingUsd.toLocaleString()} per booking` : 'Loading breakdown'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500 mb-1">Your Workspace Trips</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
            {user ? activeWorkspaceBookings.length : '0'}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            {user ? (
              <CurrencyAmount amountCents={workspaceVolumeCents} currency="USD" />
            ) : (
              'Sign in to sync bookings'
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500 mb-1">Catalog Query Latency</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
            {roundTripMs > 0 ? `${roundTripMs} ms` : stats ? `${stats.queryTimeMs} ms` : '—'}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            Live REST response time
          </div>
        </div>
      </section>

      {/* Featured International Corridors */}
      <section aria-labelledby="featured-routes-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="featured-routes-heading" className="text-lg font-semibold text-slate-900">
              Featured Travel Corridors
            </h2>
            <p className="text-sm text-slate-600">
              Select a curated international route to launch a pre-configured reservation.
            </p>
          </div>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 hover:text-sky-800 whitespace-nowrap shrink-0"
          >
            Browse All Bookings
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {featuredRoutes.map((route) => (
            <DestinationCard key={route.id} route={route} onSelectRoute={onSelectRoute} />
          ))}
        </div>
      </section>

      {/* Workspace Reservations + Recent Activity Split */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Your Active Reservations</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Persisted bookings in your TravelSync workspace
              </p>
            </div>
            <Link
              to="/bookings"
              className="text-xs font-medium text-sky-700 hover:text-sky-800 whitespace-nowrap shrink-0"
            >
              Manage All
            </Link>
          </div>

          {!user ? (
            <div className="p-8 text-center">
              <h3 className="text-sm font-semibold text-slate-900 mb-1.5">
                Sign in to manage personal & corporate reservations
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto mb-5">
                Connect your Google account to create bookings, manage multi-leg itineraries, and
                maintain your traveler directory.
              </p>
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="px-4 py-2 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors"
              >
                Sign In with Google
              </button>
            </div>
          ) : loadingBookings ? (
            <div className="p-6 space-y-3">
              <div className="h-10 bg-slate-100 rounded animate-pulse" />
              <div className="h-10 bg-slate-100 rounded animate-pulse" />
              <div className="h-10 bg-slate-100 rounded animate-pulse" />
            </div>
          ) : bookings.length === 0 ? (
            <div className="p-8 text-center">
              <h3 className="text-sm font-semibold text-slate-900 mb-1.5">
                No workspace reservations yet
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto mb-5">
                Create your first reservation or load a sample multi-leg workspace dataset to
                explore itinerary editing.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onOpenNewBooking}
                  className="px-4 py-2 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors"
                >
                  Create First Booking
                </button>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleLoadSample()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  {seeding ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FolderPlus className="w-4 h-4 text-sky-700" />
                  )}
                  Load Sample Workspace
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">PNR</th>
                    <th className="py-3 px-4">Traveler</th>
                    <th className="py-3 px-4">Route</th>
                    <th className="py-3 px-4">Departure</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {bookings.slice(0, 6).map((bk) => (
                    <tr
                      key={bk.id}
                      onClick={() => onInspectWorkspaceBooking(bk)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-6 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                        {bk.pnrCode}
                      </td>
                      <td className="py-3 px-4 text-slate-900 truncate max-w-[160px]">
                        {bk.customerName}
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
                          className="text-xs font-medium text-slate-900"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Live Booking Event Stream */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Recent Booking Events</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest reservation & itinerary updates
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {events.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">No recent booking events.</div>
            ) : (
              events.slice(0, 6).map((evt) => (
                <div key={evt.id} className="p-4 px-6">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-mono font-medium text-sky-800">{evt.pnrCode}</span>
                    <span className="font-mono tabular-nums">
                      {new Date(evt.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 leading-snug">{evt.summary}</p>
                  <div className="text-xs text-slate-500 mt-1">
                    {evt.eventType} · {evt.actor}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
