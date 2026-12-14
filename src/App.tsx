import { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store, useAppSelector } from './store/store.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { FirebaseProvider } from './components/FirebaseProvider.tsx';
import { AppLayout } from './components/AppLayout.tsx';
import { BookingModal } from './components/BookingModal.tsx';
import { BookingDrawer } from './components/BookingDrawer.tsx';
import { CustomerModal } from './components/CustomerModal.tsx';
import { OverviewPage } from './pages/OverviewPage.tsx';
import { BookingsPage } from './pages/BookingsPage.tsx';
import { ItinerariesPage } from './pages/ItinerariesPage.tsx';
import { CustomersPage } from './pages/CustomersPage.tsx';
import { AnalyticsPage } from './pages/AnalyticsPage.tsx';
import type {
  BookingRecord,
  CustomerRecord,
  FeaturedRoute,
  SyntheticBookingRecord,
} from './types/travel.ts';

function TravelSyncShell() {
  const bookings = useAppSelector((s) => s.workspace.bookings);

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<BookingRecord | null>(null);
  const [prefillRoute, setPrefillRoute] = useState<FeaturedRoute | null>(null);
  const [prefillCustomer, setPrefillCustomer] = useState<CustomerRecord | null>(null);

  const [inspectedWorkspaceBookingId, setInspectedWorkspaceBookingId] = useState<string | null>(
    null
  );
  const [inspectedCatalogBooking, setInspectedCatalogBooking] =
    useState<SyntheticBookingRecord | null>(null);

  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(null);

  const inspectedWorkspaceBooking =
    bookings.find((b) => b.id === inspectedWorkspaceBookingId) || null;

  const openNewBooking = () => {
    setEditingBooking(null);
    setPrefillRoute(null);
    setPrefillCustomer(null);
    setBookingModalOpen(true);
  };

  const openBookingForRoute = (route: FeaturedRoute) => {
    setEditingBooking(null);
    setPrefillRoute(route);
    setPrefillCustomer(null);
    setBookingModalOpen(true);
  };

  const openBookingForCustomer = (customer: CustomerRecord) => {
    setEditingBooking(null);
    setPrefillRoute(null);
    setPrefillCustomer(customer);
    setBookingModalOpen(true);
  };

  const openEditBooking = (booking: BookingRecord) => {
    setInspectedWorkspaceBookingId(null);
    setEditingBooking(booking);
    setPrefillRoute(null);
    setPrefillCustomer(null);
    setBookingModalOpen(true);
  };

  return (
    <>
      <Routes>
        <Route element={<AppLayout onOpenNewBooking={openNewBooking} />}>
          <Route
            path="/"
            element={
              <OverviewPage
                onSelectRoute={openBookingForRoute}
                onInspectWorkspaceBooking={(bk) => {
                  setInspectedCatalogBooking(null);
                  setInspectedWorkspaceBookingId(bk.id);
                }}
                onOpenNewBooking={openNewBooking}
              />
            }
          />
          <Route
            path="/bookings"
            element={
              <BookingsPage
                onInspectWorkspaceBooking={(bk) => {
                  setInspectedCatalogBooking(null);
                  setInspectedWorkspaceBookingId(bk.id);
                }}
                onInspectCatalogBooking={(cat) => {
                  setInspectedWorkspaceBookingId(null);
                  setInspectedCatalogBooking(cat);
                }}
                onOpenNewBooking={openNewBooking}
              />
            }
          />
          <Route path="/itineraries" element={<ItinerariesPage />} />
          <Route
            path="/customers"
            element={
              <CustomersPage
                onOpenNewCustomer={() => {
                  setEditingCustomer(null);
                  setCustomerModalOpen(true);
                }}
                onEditCustomer={(cust) => {
                  setEditingCustomer(cust);
                  setCustomerModalOpen(true);
                }}
                onBookForCustomer={openBookingForCustomer}
              />
            }
          />
          <Route path="/analytics" element={<AnalyticsPage />} />
        </Route>
      </Routes>

      <BookingModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        editingBooking={editingBooking}
        prefillRoute={prefillRoute}
        prefillCustomer={prefillCustomer}
      />

      <BookingDrawer
        workspaceBooking={inspectedWorkspaceBooking}
        catalogBooking={inspectedCatalogBooking}
        onClose={() => {
          setInspectedWorkspaceBookingId(null);
          setInspectedCatalogBooking(null);
        }}
        onEditWorkspaceBooking={openEditBooking}
      />

      <CustomerModal
        isOpen={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        editingCustomer={editingCustomer}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <FirebaseProvider>
          <BrowserRouter>
            <TravelSyncShell />
          </BrowserRouter>
        </FirebaseProvider>
      </Provider>
    </ErrorBoundary>
  );
}
