import React, { useEffect, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { useAuth } from './FirebaseProvider.tsx';
import { useAppDispatch, useAppSelector } from '../store/store.ts';
import { createBookingWithInitialLeg, updateBookingDetails } from '../lib/travelService.ts';
import { publishBookingEvent } from '../store/catalogSlice.ts';
import type {
  BookingRecord,
  CurrencyCode,
  CustomerRecord,
  FeaturedRoute,
  ServiceType,
} from '../types/travel.ts';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingBooking?: BookingRecord | null;
  prefillRoute?: FeaturedRoute | null;
  prefillCustomer?: CustomerRecord | null;
}

const SERVICE_TYPES: ServiceType[] = ['Flight', 'Hotel', 'Rail', 'Car Rental', 'Package'];
const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'SGD'];

export function BookingModal({
  isOpen,
  onClose,
  editingBooking,
  prefillRoute,
  prefillCustomer,
}: BookingModalProps) {
  const { user, handleSignIn, refreshWorkspace } = useAuth();
  const dispatch = useAppDispatch();
  const customers = useAppSelector((s) => s.workspace.customers);

  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [serviceType, setServiceType] = useState<ServiceType>('Flight');
  const [originCode, setOriginCode] = useState('SFO');
  const [destinationCode, setDestinationCode] = useState('HND');
  const [originCity, setOriginCity] = useState('San Francisco');
  const [destinationCity, setDestinationCity] = useState('Tokyo');
  const [carrierOrProperty, setCarrierOrProperty] = useState('ANA All Nippon');
  const [cabinOrTier, setCabinOrTier] = useState('Business');
  const [departureDate, setDepartureDate] = useState('2026-12-22');
  const [returnDate, setReturnDate] = useState('2026-12-29');
  const [passengers, setPassengers] = useState(1);
  const [amountUsd, setAmountUsd] = useState('2450');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingBooking) {
      setCustomerId(editingBooking.customerId);
      setCustomerName(editingBooking.customerName);
      setCustomerEmail(editingBooking.customerEmail);
      setServiceType(editingBooking.serviceType);
      setOriginCode(editingBooking.originCode);
      setDestinationCode(editingBooking.destinationCode);
      setOriginCity(editingBooking.originCity);
      setDestinationCity(editingBooking.destinationCity);
      setCarrierOrProperty(editingBooking.carrierOrProperty);
      setCabinOrTier(editingBooking.cabinOrTier);
      setDepartureDate(editingBooking.departureDate);
      setReturnDate(editingBooking.returnDate);
      setPassengers(editingBooking.passengers);
      setAmountUsd(String((editingBooking.totalAmountCents / 100).toFixed(2)));
      setCurrency(editingBooking.currency);
      setNotes(editingBooking.notes);
      return;
    }

    if (prefillRoute) {
      setServiceType(prefillRoute.serviceType);
      setOriginCode(prefillRoute.originCode);
      setDestinationCode(prefillRoute.destinationCode);
      setOriginCity(prefillRoute.originCity);
      setDestinationCity(prefillRoute.destinationCity);
      setCarrierOrProperty(prefillRoute.carrierOrProperty);
      setCabinOrTier(prefillRoute.cabinOrTier);
      setAmountUsd(String(prefillRoute.typicalFareUsd));
      setCurrency('USD');
      setNotes(prefillRoute.highlights);
    } else {
      setServiceType('Flight');
      setOriginCode('SFO');
      setDestinationCode('HND');
      setOriginCity('San Francisco');
      setDestinationCity('Tokyo');
      setCarrierOrProperty('ANA All Nippon');
      setCabinOrTier('Business');
      setAmountUsd('2450');
      setCurrency('USD');
      setNotes('');
    }

    if (prefillCustomer) {
      setCustomerId(prefillCustomer.id);
      setCustomerName(prefillCustomer.fullName);
      setCustomerEmail(prefillCustomer.email);
      setCabinOrTier(prefillCustomer.preferredCabin);
    } else {
      setCustomerId('');
      setCustomerName(user?.displayName || '');
      setCustomerEmail(user?.email || '');
    }
    setDepartureDate('2026-12-22');
    setReturnDate('2026-12-29');
    setPassengers(1);
  }, [isOpen, editingBooking, prefillRoute, prefillCustomer, user]);

  if (!isOpen) return null;

  const handleCustomerSelect = (selectedId: string) => {
    setCustomerId(selectedId);
    const found = customers.find((c) => c.id === selectedId);
    if (found) {
      setCustomerName(found.fullName);
      setCustomerEmail(found.email);
      setCabinOrTier(found.preferredCabin);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError(null);
    try {
      const parsedAmount = Math.max(0, Math.round(Number(amountUsd || 0) * 100));
      if (editingBooking) {
        await updateBookingDetails(editingBooking.id, {
          serviceType,
          customerName,
          customerEmail,
          originCode,
          destinationCode,
          originCity,
          destinationCity,
          carrierOrProperty,
          cabinOrTier,
          departureDate,
          returnDate,
          passengers,
          totalAmountCents: parsedAmount,
          currency,
          notes,
        });
        void dispatch(
          publishBookingEvent({
            eventType: 'ItineraryUpdated',
            pnrCode: editingBooking.pnrCode,
            summary: `Updated details for ${originCode.toUpperCase()} → ${destinationCode.toUpperCase()}`,
            actor: user.displayName || user.email || 'Operator',
          })
        );
      } else {
        const created = await createBookingWithInitialLeg(user.uid, {
          customerId,
          customerName,
          customerEmail,
          serviceType,
          originCode,
          destinationCode,
          originCity,
          destinationCity,
          carrierOrProperty,
          cabinOrTier,
          departureDate,
          returnDate,
          passengers,
          totalAmountCents: parsedAmount,
          currency,
          status: 'Confirmed',
          notes,
        });
        void dispatch(
          publishBookingEvent({
            eventType: 'BookingCreated',
            pnrCode: created.pnrCode,
            summary: `Created ${serviceType} reservation ${created.originCode} → ${created.destinationCode} for ${created.customerName}`,
            actor: user.displayName || user.email || 'Operator',
          })
        );
      }
      await refreshWorkspace();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save booking.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 sticky top-0 bg-white z-10">
          <h2 id="booking-modal-title" className="text-base font-semibold text-slate-900">
            {editingBooking ? `Edit Reservation ${editingBooking.pnrCode}` : 'New Travel Reservation'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!user ? (
          <div className="p-8 text-center">
            <h3 className="text-base font-semibold text-slate-900 mb-2">
              Sign in to save live reservations
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
              TravelSync persists reservations, multi-leg itineraries, and traveler records in your
              private Firestore workspace.
            </p>
            <button
              type="button"
              onClick={() => void handleSignIn()}
              className="px-4 py-2 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors"
            >
              Sign In with Google
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-5">
            {error && (
              <div className="p-3 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
                {error}
              </div>
            )}

            {!editingBooking && customers.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Link Existing Traveler (Optional)
                </label>
                <select
                  value={customerId}
                  onChange={(e) => handleCustomerSelect(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                >
                  <option value="">Direct / Walk-in Traveler</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.loyaltyTier} · {c.homeAirport})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Traveler Full Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Elena Vance"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Traveler Email
                </label>
                <input
                  type="email"
                  required
                  minLength={5}
                  maxLength={160}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="elena@company.com"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Service Type
                </label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value as ServiceType)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                >
                  {SERVICE_TYPES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Carrier or Property
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={carrierOrProperty}
                  onChange={(e) => setCarrierOrProperty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Cabin / Room Tier
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={50}
                  value={cabinOrTier}
                  onChange={(e) => setCabinOrTier(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Origin Code
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={5}
                  value={originCode}
                  onChange={(e) => setOriginCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Origin City
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={originCity}
                  onChange={(e) => setOriginCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Dest Code
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={5}
                  value={destinationCode}
                  onChange={(e) => setDestinationCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Destination City
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={destinationCity}
                  onChange={(e) => setDestinationCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Departure Date
                </label>
                <input
                  type="date"
                  required
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Return Date
                </label>
                <input
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Travelers
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={passengers}
                  onChange={(e) => setPassengers(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Total Fare Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={amountUsd}
                  onChange={(e) => setAmountUsd(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur} value={cur}>
                      {cur}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Reservation Notes
              </label>
              <textarea
                rows={2}
                maxLength={600}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Seat preferences, corporate billing code, special transfer requests..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-60 rounded-lg transition-colors"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingBooking ? 'Save Changes' : 'Create Reservation'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
