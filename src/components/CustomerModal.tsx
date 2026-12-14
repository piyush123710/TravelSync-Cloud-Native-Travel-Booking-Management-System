import React, { useEffect, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { useAuth } from './FirebaseProvider.tsx';
import { createCustomerRecord, updateCustomerRecord } from '../lib/travelService.ts';
import type { CabinPreference, CustomerRecord, LoyaltyTier } from '../types/travel.ts';

interface CustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingCustomer?: CustomerRecord | null;
}

const LOYALTY_TIERS: LoyaltyTier[] = ['Standard', 'Silver', 'Gold', 'Platinum'];
const CABINS: CabinPreference[] = ['Economy', 'Premium Economy', 'Business', 'First'];

export function CustomerModal({ isOpen, onClose, editingCustomer }: CustomerModalProps) {
  const { user, handleSignIn, refreshWorkspace } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+1 415 555 0140');
  const [loyaltyTier, setLoyaltyTier] = useState<LoyaltyTier>('Gold');
  const [preferredCabin, setPreferredCabin] = useState<CabinPreference>('Business');
  const [passportVerified, setPassportVerified] = useState(true);
  const [homeAirport, setHomeAirport] = useState('SFO');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingCustomer) {
      setFullName(editingCustomer.fullName);
      setEmail(editingCustomer.email);
      setPhone(editingCustomer.phone);
      setLoyaltyTier(editingCustomer.loyaltyTier);
      setPreferredCabin(editingCustomer.preferredCabin);
      setPassportVerified(editingCustomer.passportVerified);
      setHomeAirport(editingCustomer.homeAirport);
      setNotes(editingCustomer.notes);
    } else {
      setFullName('');
      setEmail('');
      setPhone('+1 415 555 0140');
      setLoyaltyTier('Gold');
      setPreferredCabin('Business');
      setPassportVerified(true);
      setHomeAirport('SFO');
      setNotes('');
    }
  }, [isOpen, editingCustomer]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError(null);
    try {
      if (editingCustomer) {
        await updateCustomerRecord(editingCustomer.id, {
          fullName,
          email,
          phone,
          loyaltyTier,
          preferredCabin,
          passportVerified,
          homeAirport,
          notes,
        });
      } else {
        await createCustomerRecord(user.uid, {
          fullName,
          email,
          phone,
          loyaltyTier,
          preferredCabin,
          passportVerified,
          homeAirport,
          notes,
        });
      }
      await refreshWorkspace();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save traveler.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="customer-modal-title" className="text-base font-semibold text-slate-900">
            {editingCustomer ? `Edit Traveler Profile` : 'Add Traveler Profile'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close traveler dialog"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!user ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-600 mb-5">
              Sign in with Google to save traveler profiles to your TravelSync directory.
            </p>
            <button
              type="button"
              onClick={() => void handleSignIn()}
              className="px-4 py-2 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg"
            >
              Sign In with Google
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
            {error && (
              <div className="p-3 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Sophia Lindqvist"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  minLength={5}
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Phone</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={32}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Loyalty Tier</label>
                <select
                  value={loyaltyTier}
                  onChange={(e) => setLoyaltyTier(e.target.value as LoyaltyTier)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  {LOYALTY_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {tier}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Cabin</label>
                <select
                  value={preferredCabin}
                  onChange={(e) => setPreferredCabin(e.target.value as CabinPreference)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  {CABINS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Home Hub</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={3}
                  value={homeAirport}
                  onChange={(e) => setHomeAirport(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={passportVerified}
                onChange={(e) => setPassportVerified(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
              />
              Passport & travel documents verified
            </label>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Travel Notes</label>
              <textarea
                rows={2}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Dietary needs, seat preference, visa notes..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-60 rounded-lg"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingCustomer ? 'Save Profile' : 'Add Traveler'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
