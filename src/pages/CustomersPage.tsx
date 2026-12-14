import { useState } from 'react';
import { Plus, Search, ShieldCheck, ShieldAlert, Pencil, Trash2, Ticket } from 'lucide-react';
import { useAuth } from '../components/FirebaseProvider.tsx';
import { useAppSelector } from '../store/store.ts';
import { deleteCustomerRecord } from '../lib/travelService.ts';
import type { CustomerRecord } from '../types/travel.ts';

interface CustomersPageProps {
  onOpenNewCustomer: () => void;
  onEditCustomer: (customer: CustomerRecord) => void;
  onBookForCustomer: (customer: CustomerRecord) => void;
}

export function CustomersPage({
  onOpenNewCustomer,
  onEditCustomer,
  onBookForCustomer,
}: CustomersPageProps) {
  const { user, handleSignIn, refreshWorkspace } = useAuth();
  const { customers, bookings, loadingCustomers } = useAppSelector((s) => s.workspace);

  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('All');

  const filtered = customers.filter((c) => {
    if (tierFilter !== 'All' && c.loyaltyTier !== tierFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.homeAirport.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleDelete = async (customerId: string) => {
    await deleteCustomerRecord(customerId);
    await refreshWorkspace();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Travelers Directory</h2>
          <p className="text-sm text-slate-600">
            Manage traveler loyalty tiers, cabin preferences, and passport verification status.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewCustomer}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start"
        >
          <Plus className="w-4 h-4" />
          Add Traveler
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search traveler name, email, or hub..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'Platinum', 'Gold', 'Silver', 'Standard'].map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  tierFilter === tier
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>
        </div>

        {!user ? (
          <div className="p-10 text-center">
            <h3 className="text-base font-semibold text-slate-900 mb-1.5">
              Sign in to manage private traveler profiles
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-5">
              Traveler contact details and passport statuses are isolated per authenticated account.
            </p>
            <button
              type="button"
              onClick={() => void handleSignIn()}
              className="px-4 py-2 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg"
            >
              Sign In with Google
            </button>
          </div>
        ) : loadingCustomers ? (
          <div className="p-6 space-y-3">
            <div className="h-10 bg-slate-100 rounded animate-pulse" />
            <div className="h-10 bg-slate-100 rounded animate-pulse" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="text-base font-semibold text-slate-900 mb-1.5">
              {customers.length === 0 ? 'No travelers added yet' : 'No travelers match your filter'}
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-5">
              Add frequent travelers to pre-fill cabin preferences and contact details on new
              reservations.
            </p>
            {customers.length === 0 && (
              <button
                type="button"
                onClick={onOpenNewCustomer}
                className="px-4 py-2 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg"
              >
                Add First Traveler
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Traveler</th>
                  <th className="py-3 px-4">Loyalty & Cabin</th>
                  <th className="py-3 px-4">Home Hub</th>
                  <th className="py-3 px-4">Passport</th>
                  <th className="py-3 px-4">Trips</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((cust) => {
                  const tripCount = bookings.filter((b) => b.customerId === cust.id).length;
                  return (
                    <tr key={cust.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-6">
                        <div className="font-medium text-slate-900">{cust.fullName}</div>
                        <div className="text-xs text-slate-500">
                          {cust.email} · <span className="font-mono">{cust.phone}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        <span className="font-medium text-slate-900">{cust.loyaltyTier}</span>
                        {' · '}
                        <span>{cust.preferredCabin}</span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900">
                        {cust.homeAirport}
                      </td>
                      <td className="py-3 px-4">
                        {cust.passportVerified ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700">
                        {tripCount}
                      </td>
                      <td className="py-3 px-6 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onBookForCustomer(cust)}
                            title="Create reservation for traveler"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-50 rounded-md whitespace-nowrap"
                          >
                            <Ticket className="w-3.5 h-3.5" />
                            Book
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditCustomer(cust)}
                            aria-label={`Edit ${cust.fullName}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(cust.id)}
                            aria-label={`Delete ${cust.fullName}`}
                            className="p-1.5 text-slate-400 hover:text-rose-700 rounded-md"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
