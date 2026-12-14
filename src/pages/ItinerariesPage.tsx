import React, { useEffect, useState } from 'react';
import { Plane, TrainFront, Building2, Car, Search, Plus } from 'lucide-react';
import { useAuth } from '../components/FirebaseProvider.tsx';
import { useAppDispatch, useAppSelector } from '../store/store.ts';
import { fetchCatalogBookingDetail } from '../store/catalogSlice.ts';
import { addItineraryLeg, fetchBookingLegs } from '../lib/travelService.ts';
import { setLoadingLegs, setSelectedBookingId, setSelectedLegs } from '../store/workspaceSlice.ts';
import { StatusLabel } from '../components/StatusLabel.tsx';
import type { LegType } from '../types/travel.ts';

function SegmentIcon({ type }: { type: LegType }) {
  switch (type) {
    case 'Flight':
      return <Plane className="w-4 h-4 text-sky-700" />;
    case 'Rail':
      return <TrainFront className="w-4 h-4 text-sky-700" />;
    case 'Hotel':
      return <Building2 className="w-4 h-4 text-sky-700" />;
    case 'Transfer':
      return <Car className="w-4 h-4 text-sky-700" />;
  }
}

export function ItinerariesPage() {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const { bookings, selectedBookingId, selectedLegs, loadingLegs } = useAppSelector(
    (s) => s.workspace
  );
  const { selectedCatalogBooking, loadingDetail } = useAppSelector((s) => s.catalog);

  const [pnrLookup, setPnrLookup] = useState('TS-25480');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [showAddSegment, setShowAddSegment] = useState(false);

  const [legType, setLegType] = useState<LegType>('Transfer');
  const [providerCode, setProviderCode] = useState('TS CHAUFFEUR');
  const [referenceNumber, setReferenceNumber] = useState('TR-502');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [startTime, setStartTime] = useState('2026-12-22 18:10');
  const [endTime, setEndTime] = useState('2026-12-22 18:50');
  const [terminalOrGate, setTerminalOrGate] = useState('Arrivals Hall');
  const [seatOrRoom, setSeatOrRoom] = useState('Executive Sedan');

  useEffect(() => {
    if (user && bookings.length > 0 && !selectedBookingId) {
      dispatch(setSelectedBookingId(bookings[0].id));
    }
  }, [user, bookings, selectedBookingId, dispatch]);

  useEffect(() => {
    if (user && selectedBookingId) {
      dispatch(setLoadingLegs(true));
      fetchBookingLegs(user.uid, selectedBookingId)
        .then((legs) => dispatch(setSelectedLegs(legs)))
        .catch(() => dispatch(setLoadingLegs(false)));
    }
  }, [user, selectedBookingId, dispatch]);

  useEffect(() => {
    if (!selectedCatalogBooking) {
      void dispatch(fetchCatalogBookingDetail('TS-25480'));
    }
  }, [selectedCatalogBooking, dispatch]);

  const activeWorkspaceBooking = bookings.find((b) => b.id === selectedBookingId) || null;
  const isTerminal =
    activeWorkspaceBooking?.status === 'Completed' ||
    activeWorkspaceBooking?.status === 'Cancelled';

  const handleLookupPnr = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    const clean = pnrLookup.trim().toUpperCase();
    if (!clean) return;
    const action = await dispatch(fetchCatalogBookingDetail(clean));
    if (fetchCatalogBookingDetail.rejected.match(action)) {
      setLookupError(`No archive record found for ${clean}. Try TS-10001 through TS-25480.`);
    }
  };

  const handleAddSegment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeWorkspaceBooking) return;
    await addItineraryLeg(user.uid, activeWorkspaceBooking.id, {
      sequence: selectedLegs.length + 1,
      legType,
      providerCode,
      referenceNumber,
      origin,
      destination,
      startTime,
      endTime,
      terminalOrGate,
      seatOrRoom,
    });
    const updated = await fetchBookingLegs(user.uid, activeWorkspaceBooking.id);
    dispatch(setSelectedLegs(updated));
    setShowAddSegment(false);
    setOrigin('');
    setDestination('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Selection Column */}
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            Archive PNR Lookup (TS-10001 to TS-25480)
          </h2>
          <form onSubmit={(e) => void handleLookupPnr(e)} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pnrLookup}
                onChange={(e) => setPnrLookup(e.target.value.toUpperCase())}
                placeholder="TS-25480"
                className="w-full pl-9 pr-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg whitespace-nowrap"
            >
              Inspect
            </button>
          </form>
          {lookupError && <p className="text-xs text-rose-700 mt-2">{lookupError}</p>}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Your Workspace Trips</h2>
          </div>
          {!user ? (
            <div className="p-5 text-xs text-slate-600">
              Sign in with Google to view and edit multi-leg itineraries in your workspace.
            </div>
          ) : bookings.length === 0 ? (
            <div className="p-5 text-xs text-slate-600">
              No workspace bookings yet. Create a booking to manage its itinerary segments.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {bookings.map((bk) => (
                <button
                  key={bk.id}
                  type="button"
                  onClick={() => dispatch(setSelectedBookingId(bk.id))}
                  className={`w-full text-left px-5 py-3.5 transition-colors ${
                    selectedBookingId === bk.id ? 'bg-sky-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs mb-1">
                    <span className="font-mono font-semibold text-slate-900">{bk.pnrCode}</span>
                    <StatusLabel status={bk.status} />
                  </div>
                  <div className="text-sm font-medium text-slate-900">
                    {bk.originCity} ({bk.originCode}) → {bk.destinationCity} ({bk.destinationCode})
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                    {bk.departureDate} · {bk.customerName}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Timeline Column */}
      <div className="lg:col-span-8 space-y-6">
        {user && activeWorkspaceBooking && (
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 mb-5">
              <div>
                <div className="text-xs text-slate-500 font-mono">
                  Workspace Itinerary · {activeWorkspaceBooking.pnrCode}
                </div>
                <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                  {activeWorkspaceBooking.originCity} → {activeWorkspaceBooking.destinationCity}
                </h2>
              </div>
              {!isTerminal && (
                <button
                  type="button"
                  onClick={() => setShowAddSegment((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Segment
                </button>
              )}
            </div>

            {showAddSegment && !isTerminal && (
              <form
                onSubmit={(e) => void handleAddSegment(e)}
                className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Type</label>
                    <select
                      value={legType}
                      onChange={(e) => setLegType(e.target.value as LegType)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    >
                      <option value="Flight">Flight</option>
                      <option value="Rail">Rail</option>
                      <option value="Hotel">Hotel</option>
                      <option value="Transfer">Transfer</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Provider</label>
                    <input
                      type="text"
                      required
                      value={providerCode}
                      onChange={(e) => setProviderCode(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Reference</label>
                    <input
                      type="text"
                      required
                      value={referenceNumber}
                      onChange={(e) => setReferenceNumber(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="Origin (e.g. Airport Terminal 2)"
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="Destination (e.g. Downtown Hotel)"
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md font-mono"
                  />
                  <input
                    type="text"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md font-mono"
                  />
                  <input
                    type="text"
                    value={terminalOrGate}
                    onChange={(e) => setTerminalOrGate(e.target.value)}
                    placeholder="Gate / Zone"
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    value={seatOrRoom}
                    onChange={(e) => setSeatOrRoom(e.target.value)}
                    placeholder="Seat / Room"
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddSegment(false)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-200 rounded-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-md"
                  >
                    Save Segment
                  </button>
                </div>
              </form>
            )}

            {loadingLegs ? (
              <div className="space-y-3">
                <div className="h-16 bg-slate-100 rounded animate-pulse" />
                <div className="h-16 bg-slate-100 rounded animate-pulse" />
              </div>
            ) : selectedLegs.length === 0 ? (
              <p className="text-sm text-slate-500">No itinerary segments recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {selectedLegs.map((leg) => (
                  <div
                    key={leg.id}
                    className="p-4 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg">
                        <SegmentIcon type={leg.legType} />
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 font-mono">
                          Segment {leg.sequence} · {leg.legType} · {leg.referenceNumber}
                        </div>
                        <div className="text-sm font-semibold text-slate-900 mt-0.5">
                          {leg.origin} → {leg.destination}
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          <span className="font-mono tabular-nums">
                            {leg.startTime} — {leg.endTime}
                          </span>
                          {' · '}
                          <span>{leg.terminalOrGate}</span>
                          {' · '}
                          <span>{leg.seatOrRoom}</span>
                        </div>
                      </div>
                    </div>
                    <StatusLabel status={leg.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Archive Multi-Leg Inspector */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="pb-4 border-b border-slate-200 mb-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500 font-mono">
                Archive Itinerary · {selectedCatalogBooking?.pnrCode || pnrLookup}
              </div>
              <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                {selectedCatalogBooking
                  ? `${selectedCatalogBooking.originCity} (${selectedCatalogBooking.originCode}) → ${selectedCatalogBooking.destinationCity} (${selectedCatalogBooking.destinationCode})`
                  : 'Loading itinerary...'}
              </h2>
            </div>
            {selectedCatalogBooking && <StatusLabel status={selectedCatalogBooking.status} />}
          </div>

          {loadingDetail ? (
            <div className="space-y-3">
              <div className="h-16 bg-slate-100 rounded animate-pulse" />
              <div className="h-16 bg-slate-100 rounded animate-pulse" />
            </div>
          ) : selectedCatalogBooking?.legs ? (
            <div className="space-y-3">
              {selectedCatalogBooking.legs.map((leg) => (
                <div
                  key={leg.sequence}
                  className="p-4 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg">
                      <SegmentIcon type={leg.legType} />
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 font-mono">
                        Segment {leg.sequence} · {leg.legType} · {leg.referenceNumber}
                      </div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5">
                        {leg.origin} → {leg.destination}
                      </div>
                      <div className="text-xs text-slate-600 mt-1">
                        <span className="font-mono tabular-nums">
                          {leg.startTime} — {leg.endTime}
                        </span>
                        {' · '}
                        <span>{leg.terminalOrGate}</span>
                        {' · '}
                        <span>{leg.seatOrRoom}</span>
                      </div>
                    </div>
                  </div>
                  <StatusLabel status={leg.status} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Enter a PNR above to view its multi-leg timeline.</p>
          )}
        </div>
      </div>
    </div>
  );
}
