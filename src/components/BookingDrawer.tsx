import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Lock,
  Copy,
  Check,
  Plane,
  TrainFront,
  Building2,
  Car,
  Loader2,
  Pencil,
} from 'lucide-react';
import { useAuth } from './FirebaseProvider.tsx';
import { useAppDispatch, useAppSelector } from '../store/store.ts';
import { setSelectedLegs, setLoadingLegs } from '../store/workspaceSlice.ts';
import { publishBookingEvent } from '../store/catalogSlice.ts';
import {
  addItineraryLeg,
  createBookingWithInitialLeg,
  deleteBookingRecord,
  deleteItineraryLeg,
  fetchBookingLegs,
  updateBookingStatus,
  updateItineraryLegStatus,
} from '../lib/travelService.ts';
import { StatusLabel } from './StatusLabel.tsx';
import { CurrencyAmount } from './CurrencyAmount.tsx';
import type {
  BookingRecord,
  BookingStatus,
  LegStatus,
  LegType,
  SyntheticBookingRecord,
} from '../types/travel.ts';

interface BookingDrawerProps {
  workspaceBooking: BookingRecord | null;
  catalogBooking: SyntheticBookingRecord | null;
  onClose: () => void;
  onEditWorkspaceBooking: (booking: BookingRecord) => void;
}

function LegTypeIcon({ type }: { type: LegType }) {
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

export function BookingDrawer({
  workspaceBooking,
  catalogBooking,
  onClose,
  onEditWorkspaceBooking,
}: BookingDrawerProps) {
  const { user, handleSignIn, refreshWorkspace } = useAuth();
  const dispatch = useAppDispatch();
  const { selectedLegs, loadingLegs } = useAppSelector((s) => s.workspace);

  const [busyAction, setBusyAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [showAddLeg, setShowAddLeg] = useState(false);
  const [legType, setLegType] = useState<LegType>('Transfer');
  const [providerCode, setProviderCode] = useState('TS CHAUFFEUR');
  const [referenceNumber, setReferenceNumber] = useState('TR-204');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [startTime, setStartTime] = useState('2026-12-22 18:00');
  const [endTime, setEndTime] = useState('2026-12-22 18:45');
  const [terminalOrGate, setTerminalOrGate] = useState('Arrivals Hall');
  const [seatOrRoom, setSeatOrRoom] = useState('Executive Sedan');

  useEffect(() => {
    setActionError(null);
    setShowAddLeg(false);
    if (workspaceBooking && user) {
      dispatch(setLoadingLegs(true));
      fetchBookingLegs(user.uid, workspaceBooking.id)
        .then((legs) => dispatch(setSelectedLegs(legs)))
        .catch((err) => {
          dispatch(setLoadingLegs(false));
          setActionError(err instanceof Error ? err.message : 'Unable to load itinerary legs.');
        });
    }
  }, [workspaceBooking, user, dispatch]);

  if (!workspaceBooking && !catalogBooking) return null;

  const isTerminal = workspaceBooking
    ? workspaceBooking.status === 'Completed' || workspaceBooking.status === 'Cancelled'
    : false;

  const handleStatusChange = async (nextStatus: BookingStatus) => {
    if (!workspaceBooking || !user) return;
    setBusyAction(true);
    setActionError(null);
    try {
      await updateBookingStatus(workspaceBooking.id, nextStatus);
      const evtType =
        nextStatus === 'Checked In'
          ? 'CheckInCompleted'
          : nextStatus === 'Cancelled'
            ? 'ReservationCancelled'
            : 'ReservationConfirmed';
      void dispatch(
        publishBookingEvent({
          eventType: evtType,
          pnrCode: workspaceBooking.pnrCode,
          summary: `Status updated to ${nextStatus} for ${workspaceBooking.originCode} → ${workspaceBooking.destinationCode}`,
          actor: user.displayName || user.email || 'Operator',
        })
      );
      await refreshWorkspace();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteBooking = async () => {
    if (!workspaceBooking) return;
    setBusyAction(true);
    setActionError(null);
    try {
      await deleteBookingRecord(workspaceBooking.id);
      await refreshWorkspace();
      onClose();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddLeg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceBooking || !user) return;
    setBusyAction(true);
    setActionError(null);
    try {
      await addItineraryLeg(user.uid, workspaceBooking.id, {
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
      const updated = await fetchBookingLegs(user.uid, workspaceBooking.id);
      dispatch(setSelectedLegs(updated));
      setShowAddLeg(false);
      setOrigin('');
      setDestination('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to add itinerary leg.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleLegStatus = async (legId: string, status: LegStatus) => {
    if (!workspaceBooking || !user) return;
    setBusyAction(true);
    try {
      await updateItineraryLegStatus(workspaceBooking.id, legId, status);
      const updated = await fetchBookingLegs(user.uid, workspaceBooking.id);
      dispatch(setSelectedLegs(updated));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update leg status.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteLeg = async (legId: string) => {
    if (!workspaceBooking || !user) return;
    setBusyAction(true);
    try {
      await deleteItineraryLeg(workspaceBooking.id, legId);
      const updated = await fetchBookingLegs(user.uid, workspaceBooking.id);
      dispatch(setSelectedLegs(updated));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not remove leg.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleCloneCatalogToWorkspace = async () => {
    if (!catalogBooking) return;
    if (!user) {
      await handleSignIn();
      return;
    }
    setBusyAction(true);
    setActionError(null);
    try {
      const created = await createBookingWithInitialLeg(user.uid, {
        customerName: catalogBooking.customerName,
        customerEmail: catalogBooking.customerEmail,
        serviceType: catalogBooking.serviceType,
        originCode: catalogBooking.originCode,
        destinationCode: catalogBooking.destinationCode,
        originCity: catalogBooking.originCity,
        destinationCity: catalogBooking.destinationCity,
        carrierOrProperty: catalogBooking.carrierOrProperty,
        cabinOrTier: catalogBooking.cabinOrTier,
        departureDate: catalogBooking.departureDate,
        returnDate: catalogBooking.returnDate,
        passengers: catalogBooking.passengers,
        totalAmountCents: catalogBooking.totalAmountCents,
        currency: catalogBooking.currency,
        status: 'Confirmed',
        notes: `Cloned from archive ${catalogBooking.pnrCode}`,
      });
      void dispatch(
        publishBookingEvent({
          eventType: 'BookingCreated',
          pnrCode: created.pnrCode,
          summary: `Cloned archive ${catalogBooking.pnrCode} into workspace as ${created.pnrCode}`,
          actor: user.displayName || user.email || 'Operator',
        })
      );
      await refreshWorkspace();
      onClose();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to clone booking.');
    } finally {
      setBusyAction(false);
    }
  };

  const active = workspaceBooking || catalogBooking!;

  const handleCopyBrief = () => {
    const brief = `${active.pnrCode} · ${active.customerName} · ${active.originCode} → ${active.destinationCode} (${active.departureDate}) · ${active.carrierOrProperty} · ${active.status}`;
    void navigator.clipboard?.writeText(brief);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/45 flex justify-end" role="dialog" aria-modal="true">
      <div className="bg-white border-l border-slate-200 w-full max-w-xl h-full overflow-y-auto flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 sticky top-0 bg-white z-10">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-medium text-slate-700">{active.pnrCode}</span>
              <span aria-hidden="true">·</span>
              <span>{active.serviceType}</span>
              <span aria-hidden="true">·</span>
              <span>{workspaceBooking ? 'Workspace Record' : 'Archive Record'}</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
              {active.originCity} ({active.originCode}) → {active.destinationCity} ({active.destinationCode})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking details"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {actionError && (
            <div className="p-3 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
              {actionError}
            </div>
          )}

          {/* Summary Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-200">
            <div>
              <div className="text-xs text-slate-500 mb-1">Status</div>
              <StatusLabel status={active.status} />
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Total Fare</div>
              <CurrencyAmount
                amountCents={active.totalAmountCents}
                currency={active.currency}
                className="text-sm font-semibold text-slate-900"
              />
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Departure</div>
              <div className="font-mono tabular-nums text-sm text-slate-900">
                {active.departureDate}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Travelers</div>
              <div className="font-mono tabular-nums text-sm text-slate-900">
                {active.passengers} {active.passengers === 1 ? 'pax' : 'pax'}
              </div>
            </div>
          </div>

          {/* Traveler & Carrier Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-slate-200 text-sm">
            <div>
              <div className="text-xs text-slate-500 mb-1">Primary Traveler</div>
              <div className="font-medium text-slate-900">{active.customerName}</div>
              <div className="text-xs text-slate-600">{active.customerEmail}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Carrier / Property</div>
              <div className="font-medium text-slate-900">{active.carrierOrProperty}</div>
              <div className="text-xs text-slate-600">{active.cabinOrTier}</div>
            </div>
          </div>

          {/* Workspace Status & Edit Actions */}
          {workspaceBooking && (
            <div className="space-y-3 pb-5 border-b border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700">Reservation Actions</span>
                {isTerminal && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Lock className="w-3.5 h-3.5" />
                    Finalized ({workspaceBooking.status})
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {workspaceBooking.status === 'Pending' && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleStatusChange('Confirmed')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Confirm Booking
                  </button>
                )}
                {workspaceBooking.status === 'Confirmed' && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleStatusChange('Checked In')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Check In Traveler
                  </button>
                )}
                {(workspaceBooking.status === 'Confirmed' ||
                  workspaceBooking.status === 'Checked In') && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleStatusChange('Completed')}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Mark Completed
                  </button>
                )}
                {!isTerminal && (
                  <>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => onEditWorkspaceBooking(workspaceBooking)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Details
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void handleStatusChange('Cancelled')}
                      className="px-3 py-1.5 text-xs font-medium text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Cancel Reservation
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleCopyBrief}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Summary'}
                </button>
              </div>
            </div>
          )}

          {/* Archive Action */}
          {catalogBooking && (
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200">
              <div className="text-xs text-slate-600">
                Document key: <span className="font-mono text-slate-800">{catalogBooking.documentKey}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyBrief}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Summary'}
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleCloneCatalogToWorkspace()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  {busyAction && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {user ? 'Clone to My Workspace' : 'Sign In to Clone'}
                </button>
              </div>
            </div>
          )}

          {/* Itinerary Timeline */}
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3 className="text-sm font-semibold text-slate-900">Itinerary Segments</h3>
              {workspaceBooking && !isTerminal && (
                <button
                  type="button"
                  onClick={() => setShowAddLeg((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Segment
                </button>
              )}
            </div>

            {showAddLeg && workspaceBooking && !isTerminal && (
              <form
                onSubmit={(e) => void handleAddLeg(e)}
                className="mb-5 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
              >
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Segment Type</label>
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
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Origin / Location</label>
                    <input
                      type="text"
                      required
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      placeholder="HND Arrivals"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Destination</label>
                    <input
                      type="text"
                      required
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder="Otemachi Hotel"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Start Time</label>
                    <input
                      type="text"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">End Time</label>
                    <input
                      type="text"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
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
                    <label className="block text-xs text-slate-600 mb-1">Gate / Zone</label>
                    <input
                      type="text"
                      value={terminalOrGate}
                      onChange={(e) => setTerminalOrGate(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Seat / Room</label>
                    <input
                      type="text"
                      value={seatOrRoom}
                      onChange={(e) => setSeatOrRoom(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddLeg(false)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-200 rounded-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-md"
                  >
                    Save Segment
                  </button>
                </div>
              </form>
            )}

            {workspaceBooking ? (
              loadingLegs ? (
                <div className="space-y-3">
                  <div className="h-20 bg-slate-100 rounded-lg animate-pulse" />
                  <div className="h-20 bg-slate-100 rounded-lg animate-pulse" />
                </div>
              ) : selectedLegs.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  No itinerary segments recorded yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {selectedLegs.map((leg) => (
                    <div
                      key={leg.id}
                      className="p-4 border border-slate-200 rounded-lg flex items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 p-2 bg-slate-50 border border-slate-200 rounded-lg">
                          <LegTypeIcon type={leg.legType} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-medium text-slate-700">
                              #{leg.sequence} · {leg.referenceNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{leg.providerCode}</span>
                          </div>
                          <div className="text-sm font-medium text-slate-900 mt-0.5">
                            {leg.origin} → {leg.destination}
                          </div>
                          <div className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                            {leg.startTime} — {leg.endTime}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            {leg.terminalOrGate} · {leg.seatOrRoom}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <StatusLabel status={leg.status} />
                        {!isTerminal && (
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Status for segment ${leg.sequence}`}
                              value={leg.status}
                              onChange={(e) =>
                                void handleLegStatus(leg.id, e.target.value as LegStatus)
                              }
                              className="text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                            >
                              <option value="Scheduled">Scheduled</option>
                              <option value="Boarding">Boarding</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                            <button
                              type="button"
                              aria-label="Remove segment"
                              onClick={() => void handleDeleteLeg(leg.id)}
                              className="p-1 text-slate-400 hover:text-rose-700 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-3">
                {(catalogBooking?.legs || []).map((leg) => (
                  <div
                    key={leg.sequence}
                    className="p-4 border border-slate-200 rounded-lg flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 p-2 bg-slate-50 border border-slate-200 rounded-lg">
                        <LegTypeIcon type={leg.legType} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-medium text-slate-700">
                            #{leg.sequence} · {leg.referenceNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{leg.providerCode}</span>
                        </div>
                        <div className="text-sm font-medium text-slate-900 mt-0.5">
                          {leg.origin} → {leg.destination}
                        </div>
                        <div className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                          {leg.startTime} — {leg.endTime}
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          {leg.terminalOrGate} · {leg.seatOrRoom}
                        </div>
                      </div>
                    </div>
                    <StatusLabel status={leg.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {workspaceBooking && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void handleDeleteBooking()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 hover:text-rose-800"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Reservation
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
