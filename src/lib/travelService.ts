import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase.ts';
import { handleFirestoreError, OperationType } from './firestoreErrors.ts';
import type {
  BookingRecord,
  BookingStatus,
  CabinPreference,
  CurrencyCode,
  CustomerRecord,
  ItineraryLegRecord,
  LegStatus,
  LegType,
  LoyaltyTier,
  ServiceType,
  UserProfileRecord,
} from '../types/travel.ts';

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (cleaned.length >= 1) return cleaned;
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function clampStr(val: string, min: number, max: number, fallback: string): string {
  const trimmed = val.trim().slice(0, max);
  if (trimmed.length < min) return fallback.slice(0, max);
  return trimmed;
}

function formatAirportCode(val: string, fallback = 'JFK'): string {
  const cleaned = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  return cleaned.length >= 3 ? cleaned : fallback;
}

function formatTimestamp(val: unknown): string | undefined {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return undefined;
}

export async function ensureUserProfile(
  uid: string,
  displayName: string
): Promise<UserProfileRecord> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid),
        displayName: String(data.displayName),
        loyaltyTier: (data.loyaltyTier as LoyaltyTier) || 'Gold',
        homeAirport: String(data.homeAirport || 'SFO'),
        createdAt: formatTimestamp(data.createdAt),
        updatedAt: formatTimestamp(data.updatedAt),
      };
    }

    const cleanName = clampStr(displayName || 'TravelSync Operator', 1, 100, 'TravelSync Operator');
    await setDoc(ref, {
      uid,
      displayName: cleanName,
      loyaltyTier: 'Gold',
      homeAirport: 'SFO',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid,
      displayName: cleanName,
      loyaltyTier: 'Gold',
      homeAirport: 'SFO',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserBookings(uid: string): Promise<BookingRecord[]> {
  const path = 'bookings';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          pnrCode: String(data.pnrCode),
          customerId: String(data.customerId || ''),
          customerName: String(data.customerName),
          customerEmail: String(data.customerEmail),
          serviceType: data.serviceType as ServiceType,
          originCode: String(data.originCode),
          destinationCode: String(data.destinationCode),
          originCity: String(data.originCity),
          destinationCity: String(data.destinationCity),
          carrierOrProperty: String(data.carrierOrProperty),
          cabinOrTier: String(data.cabinOrTier),
          departureDate: String(data.departureDate),
          returnDate: String(data.returnDate || ''),
          passengers: Number(data.passengers),
          totalAmountCents: Number(data.totalAmountCents),
          currency: data.currency as CurrencyCode,
          status: data.status as BookingStatus,
          notes: String(data.notes || ''),
          createdAt: formatTimestamp(data.createdAt),
          updatedAt: formatTimestamp(data.updatedAt),
        };
      })
      .sort((a, b) => (b.departureDate || '').localeCompare(a.departureDate || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createBookingWithInitialLeg(
  uid: string,
  input: {
    pnrCode?: string;
    customerId?: string;
    customerName: string;
    customerEmail: string;
    serviceType: ServiceType;
    originCode: string;
    destinationCode: string;
    originCity: string;
    destinationCity: string;
    carrierOrProperty: string;
    cabinOrTier: string;
    departureDate: string;
    returnDate: string;
    passengers: number;
    totalAmountCents: number;
    currency: CurrencyCode;
    status?: BookingStatus;
    notes?: string;
  }
): Promise<BookingRecord> {
  const bookingId = sanitizeId(`bk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, 'bk');
  const legId = sanitizeId(`leg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, 'leg');
  const path = `bookings/${bookingId}`;

  const pnrCode = (input.pnrCode || `TS-${Math.floor(30000 + Math.random() * 69999)}`)
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 12);

  const originCode = formatAirportCode(input.originCode, 'SFO');
  const destinationCode = formatAirportCode(input.destinationCode, 'HND');
  const originCity = clampStr(input.originCity, 2, 80, 'San Francisco');
  const destinationCity = clampStr(input.destinationCity, 2, 80, 'Tokyo');
  const carrierOrProperty = clampStr(input.carrierOrProperty, 2, 100, 'TravelSync Partner');
  const cabinOrTier = clampStr(input.cabinOrTier, 2, 50, 'Business');
  const departureDate = /^\d{4}-\d{2}-\d{2}$/.test(input.departureDate)
    ? input.departureDate
    : new Date().toISOString().slice(0, 10);
  const returnDate = /^\d{4}-\d{2}-\d{2}$/.test(input.returnDate) ? input.returnDate : '';
  const passengers = Math.min(20, Math.max(1, Math.round(input.passengers || 1)));
  const totalAmountCents = Math.min(100000000, Math.max(0, Math.round(input.totalAmountCents || 0)));
  const status: BookingStatus = input.status || 'Confirmed';

  const payload = {
    ownerId: uid,
    pnrCode: pnrCode.length >= 6 ? pnrCode : `TS-${Math.floor(30000 + Math.random() * 69999)}`,
    customerId: input.customerId ? sanitizeId(input.customerId, 'cust') : '',
    customerName: clampStr(input.customerName, 2, 120, 'Guest Traveler'),
    customerEmail: clampStr(input.customerEmail, 5, 160, 'traveler@example.com'),
    serviceType: input.serviceType,
    originCode,
    destinationCode,
    originCity,
    destinationCity,
    carrierOrProperty,
    cabinOrTier,
    departureDate,
    returnDate,
    passengers,
    totalAmountCents,
    currency: input.currency,
    status,
    notes: clampStr(input.notes || '', 0, 600, ''),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const legType: LegType =
    input.serviceType === 'Rail' ? 'Rail' : input.serviceType === 'Hotel' ? 'Hotel' : 'Flight';

  const legPayload = {
    ownerId: uid,
    bookingId,
    sequence: 1,
    legType,
    providerCode: carrierOrProperty.slice(0, 24).toUpperCase(),
    referenceNumber: `${originCode}-${payload.pnrCode.replace('TS-', '')}`,
    origin: `${originCity} (${originCode})`,
    destination: `${destinationCity} (${destinationCode})`,
    startTime: `${departureDate} 09:15`,
    endTime: `${departureDate} 17:40`,
    terminalOrGate: legType === 'Rail' ? 'Platform 3' : legType === 'Hotel' ? 'Main Lobby' : 'Terminal 2 · Gate A4',
    seatOrRoom: legType === 'Hotel' ? 'Executive Suite' : 'Seat 2A',
    status: 'Scheduled' as LegStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'bookings', bookingId), payload);
    batch.set(doc(db, 'bookings', bookingId, 'legs', legId), legPayload);
    await batch.commit();

    return {
      ...payload,
      id: bookingId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBookingStatus(
  bookingId: string,
  nextStatus: BookingStatus
): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBookingDetails(
  bookingId: string,
  updates: {
    serviceType: ServiceType;
    customerName: string;
    customerEmail: string;
    originCode: string;
    destinationCode: string;
    originCity: string;
    destinationCity: string;
    carrierOrProperty: string;
    cabinOrTier: string;
    departureDate: string;
    returnDate: string;
    passengers: number;
    totalAmountCents: number;
    currency: CurrencyCode;
    notes: string;
  }
): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      serviceType: updates.serviceType,
      customerName: clampStr(updates.customerName, 2, 120, 'Guest Traveler'),
      customerEmail: clampStr(updates.customerEmail, 5, 160, 'traveler@example.com'),
      originCode: formatAirportCode(updates.originCode, 'SFO'),
      destinationCode: formatAirportCode(updates.destinationCode, 'HND'),
      originCity: clampStr(updates.originCity, 2, 80, 'San Francisco'),
      destinationCity: clampStr(updates.destinationCity, 2, 80, 'Tokyo'),
      carrierOrProperty: clampStr(updates.carrierOrProperty, 2, 100, 'TravelSync Partner'),
      cabinOrTier: clampStr(updates.cabinOrTier, 2, 50, 'Business'),
      departureDate: /^\d{4}-\d{2}-\d{2}$/.test(updates.departureDate)
        ? updates.departureDate
        : new Date().toISOString().slice(0, 10),
      returnDate: /^\d{4}-\d{2}-\d{2}$/.test(updates.returnDate) ? updates.returnDate : '',
      passengers: Math.min(20, Math.max(1, Math.round(updates.passengers || 1))),
      totalAmountCents: Math.min(100000000, Math.max(0, Math.round(updates.totalAmountCents || 0))),
      currency: updates.currency,
      notes: clampStr(updates.notes || '', 0, 600, ''),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBookingRecord(bookingId: string): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    const legsSnap = await getDocs(
      query(collection(db, 'bookings', bookingId, 'legs'), limit(50))
    );
    const batch = writeBatch(db);
    legsSnap.docs.forEach((legDoc) => batch.delete(legDoc.ref));
    batch.delete(doc(db, 'bookings', bookingId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchBookingLegs(
  uid: string,
  bookingId: string
): Promise<ItineraryLegRecord[]> {
  const path = `bookings/${bookingId}/legs`;
  try {
    const q = query(
      collection(db, 'bookings', bookingId, 'legs'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          bookingId: String(data.bookingId),
          sequence: Number(data.sequence),
          legType: data.legType as LegType,
          providerCode: String(data.providerCode),
          referenceNumber: String(data.referenceNumber),
          origin: String(data.origin),
          destination: String(data.destination),
          startTime: String(data.startTime),
          endTime: String(data.endTime),
          terminalOrGate: String(data.terminalOrGate || ''),
          seatOrRoom: String(data.seatOrRoom || ''),
          status: data.status as LegStatus,
          createdAt: formatTimestamp(data.createdAt),
          updatedAt: formatTimestamp(data.updatedAt),
        };
      })
      .sort((a, b) => a.sequence - b.sequence);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addItineraryLeg(
  uid: string,
  bookingId: string,
  input: {
    sequence: number;
    legType: LegType;
    providerCode: string;
    referenceNumber: string;
    origin: string;
    destination: string;
    startTime: string;
    endTime: string;
    terminalOrGate: string;
    seatOrRoom: string;
    status?: LegStatus;
  }
): Promise<ItineraryLegRecord> {
  const legId = sanitizeId(`leg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, 'leg');
  const path = `bookings/${bookingId}/legs/${legId}`;
  const payload = {
    ownerId: uid,
    bookingId,
    sequence: Math.min(50, Math.max(1, Math.round(input.sequence || 1))),
    legType: input.legType,
    providerCode: clampStr(input.providerCode, 2, 40, 'TS-AIR'),
    referenceNumber: clampStr(input.referenceNumber, 2, 40, 'SEG-101'),
    origin: clampStr(input.origin, 2, 80, 'Origin'),
    destination: clampStr(input.destination, 2, 80, 'Destination'),
    startTime: clampStr(input.startTime, 4, 40, '09:00'),
    endTime: clampStr(input.endTime, 4, 40, '12:00'),
    terminalOrGate: clampStr(input.terminalOrGate, 0, 40, ''),
    seatOrRoom: clampStr(input.seatOrRoom, 0, 40, ''),
    status: input.status || ('Scheduled' as LegStatus),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'bookings', bookingId, 'legs', legId), payload);
    return {
      ...payload,
      id: legId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateItineraryLegStatus(
  bookingId: string,
  legId: string,
  status: LegStatus
): Promise<void> {
  const path = `bookings/${bookingId}/legs/${legId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId, 'legs', legId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteItineraryLeg(bookingId: string, legId: string): Promise<void> {
  const path = `bookings/${bookingId}/legs/${legId}`;
  try {
    await deleteDoc(doc(db, 'bookings', bookingId, 'legs', legId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserCustomers(uid: string): Promise<CustomerRecord[]> {
  const path = 'customers';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          fullName: String(data.fullName),
          email: String(data.email),
          phone: String(data.phone),
          loyaltyTier: data.loyaltyTier as LoyaltyTier,
          preferredCabin: data.preferredCabin as CabinPreference,
          passportVerified: Boolean(data.passportVerified),
          homeAirport: String(data.homeAirport),
          notes: String(data.notes || ''),
          createdAt: formatTimestamp(data.createdAt),
          updatedAt: formatTimestamp(data.updatedAt),
        };
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCustomerRecord(
  uid: string,
  input: {
    fullName: string;
    email: string;
    phone: string;
    loyaltyTier: LoyaltyTier;
    preferredCabin: CabinPreference;
    passportVerified: boolean;
    homeAirport: string;
    notes?: string;
  }
): Promise<CustomerRecord> {
  const customerId = sanitizeId(`cust_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, 'cust');
  const path = `customers/${customerId}`;
  const homeAirport = input.homeAirport.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);

  const payload = {
    ownerId: uid,
    fullName: clampStr(input.fullName, 2, 120, 'Traveler'),
    email: clampStr(input.email, 5, 160, 'traveler@example.com'),
    phone: clampStr(input.phone, 5, 32, '+1 415 555 0100'),
    loyaltyTier: input.loyaltyTier,
    preferredCabin: input.preferredCabin,
    passportVerified: Boolean(input.passportVerified),
    homeAirport: homeAirport.length === 3 ? homeAirport : 'SFO',
    notes: clampStr(input.notes || '', 0, 500, ''),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'customers', customerId), payload);
    return {
      ...payload,
      id: customerId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCustomerRecord(
  customerId: string,
  input: {
    fullName: string;
    email: string;
    phone: string;
    loyaltyTier: LoyaltyTier;
    preferredCabin: CabinPreference;
    passportVerified: boolean;
    homeAirport: string;
    notes: string;
  }
): Promise<void> {
  const path = `customers/${customerId}`;
  const homeAirport = input.homeAirport.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
  try {
    await updateDoc(doc(db, 'customers', customerId), {
      fullName: clampStr(input.fullName, 2, 120, 'Traveler'),
      email: clampStr(input.email, 5, 160, 'traveler@example.com'),
      phone: clampStr(input.phone, 5, 32, '+1 415 555 0100'),
      loyaltyTier: input.loyaltyTier,
      preferredCabin: input.preferredCabin,
      passportVerified: Boolean(input.passportVerified),
      homeAirport: homeAirport.length === 3 ? homeAirport : 'SFO',
      notes: clampStr(input.notes || '', 0, 500, ''),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomerRecord(customerId: string): Promise<void> {
  const path = `customers/${customerId}`;
  try {
    await deleteDoc(doc(db, 'customers', customerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleWorkspace(
  uid: string,
  userEmail: string,
  userName: string
): Promise<void> {
  const path = 'bookings';
  try {
    const batch = writeBatch(db);
    const cust1Id = `cust_sample_1_${uid.slice(0, 8)}`;
    const cust2Id = `cust_sample_2_${uid.slice(0, 8)}`;

    batch.set(doc(db, 'customers', cust1Id), {
      ownerId: uid,
      fullName: userName || 'Elena Vance',
      email: userEmail || 'elena.vance@corporate-travel.example',
      phone: '+1 415 890 2310',
      loyaltyTier: 'Platinum',
      preferredCabin: 'Business',
      passportVerified: true,
      homeAirport: 'SFO',
      notes: 'Window seat preference, TSA PreCheck & Global Entry verified.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'customers', cust2Id), {
      ownerId: uid,
      fullName: 'Kenji Takahashi',
      email: 'kenji.takahashi@pacific-ops.example',
      phone: '+81 3 5550 1942',
      loyaltyTier: 'Gold',
      preferredCabin: 'First',
      passportVerified: true,
      homeAirport: 'HND',
      notes: 'Requires ground chauffeur transfer on international arrivals.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const bk1Id = `bk_sample_1_${uid.slice(0, 8)}`;
    const bk2Id = `bk_sample_2_${uid.slice(0, 8)}`;
    const bk3Id = `bk_sample_3_${uid.slice(0, 8)}`;

    batch.set(doc(db, 'bookings', bk1Id), {
      ownerId: uid,
      pnrCode: 'TS-90412',
      customerId: cust1Id,
      customerName: userName || 'Elena Vance',
      customerEmail: userEmail || 'elena.vance@corporate-travel.example',
      serviceType: 'Package',
      originCode: 'SFO',
      destinationCode: 'HND',
      originCity: 'San Francisco',
      destinationCity: 'Tokyo',
      carrierOrProperty: 'ANA All Nippon + Aman Tokyo',
      cabinOrTier: 'Business + Panoramic Suite',
      departureDate: '2026-12-20',
      returnDate: '2026-12-26',
      passengers: 1,
      totalAmountCents: 685000,
      currency: 'USD',
      status: 'Confirmed',
      notes: 'Executive summit trip including Tokyo Bay suite and Haneda VIP transfer.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'bookings', bk1Id, 'legs', `leg_1_${bk1Id}`), {
      ownerId: uid,
      bookingId: bk1Id,
      sequence: 1,
      legType: 'Flight',
      providerCode: 'NH 007',
      referenceNumber: 'SFO-HND-90412',
      origin: 'San Francisco (SFO)',
      destination: 'Tokyo Haneda (HND)',
      startTime: '2026-12-20 11:30',
      endTime: '2026-12-21 15:45',
      terminalOrGate: 'Intl Terminal · Gate G6',
      seatOrRoom: 'Seat 5A (Business)',
      status: 'Scheduled',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'bookings', bk1Id, 'legs', `leg_2_${bk1Id}`), {
      ownerId: uid,
      bookingId: bk1Id,
      sequence: 2,
      legType: 'Hotel',
      providerCode: 'AMAN TOKYO',
      referenceNumber: 'HT-90412',
      origin: 'Otemachi Tower',
      destination: 'Otemachi Tower',
      startTime: '2026-12-21 17:00',
      endTime: '2026-12-26 11:00',
      terminalOrGate: 'Private Concierge',
      seatOrRoom: 'Suite 3408',
      status: 'Scheduled',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'bookings', bk2Id), {
      ownerId: uid,
      pnrCode: 'TS-90418',
      customerId: cust2Id,
      customerName: 'Kenji Takahashi',
      customerEmail: 'kenji.takahashi@pacific-ops.example',
      serviceType: 'Rail',
      originCode: 'CDG',
      destinationCode: 'ZRH',
      originCity: 'Paris',
      destinationCity: 'Zurich',
      carrierOrProperty: 'SBB EuroCity Express',
      cabinOrTier: 'First Class Panoramic',
      departureDate: '2026-12-28',
      returnDate: '2026-12-30',
      passengers: 2,
      totalAmountCents: 98000,
      currency: 'CHF',
      status: 'Checked In',
      notes: 'Alpine rail corridor with quiet coach seating.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'bookings', bk3Id), {
      ownerId: uid,
      pnrCode: 'TS-90425',
      customerId: cust1Id,
      customerName: userName || 'Elena Vance',
      customerEmail: userEmail || 'elena.vance@corporate-travel.example',
      serviceType: 'Flight',
      originCode: 'JFK',
      destinationCode: 'LHR',
      originCity: 'New York',
      destinationCity: 'London',
      carrierOrProperty: 'British Airways Club Suite',
      cabinOrTier: 'Business',
      departureDate: '2027-01-12',
      returnDate: '2027-01-16',
      passengers: 1,
      totalAmountCents: 342000,
      currency: 'USD',
      status: 'Pending',
      notes: 'Awaiting corporate travel policy sign-off.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
