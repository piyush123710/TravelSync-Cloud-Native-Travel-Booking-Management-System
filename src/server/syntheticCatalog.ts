import type {
  BookingEventRecord,
  BookingStatus,
  CatalogQueryResponse,
  CatalogStatsResponse,
  CurrencyCode,
  FeaturedRoute,
  LegStatus,
  LegType,
  LoyaltyTier,
  ServiceType,
  SyntheticBookingRecord,
  SyntheticLeg,
} from '../types/travel.ts';

const TOTAL_SYNTHETIC_RECORDS = 15480;

const HUBS = [
  { code: 'JFK', city: 'New York' },
  { code: 'LHR', city: 'London' },
  { code: 'HND', city: 'Tokyo' },
  { code: 'ZRH', city: 'Zurich' },
  { code: 'SIN', city: 'Singapore' },
  { code: 'CDG', city: 'Paris' },
  { code: 'FRA', city: 'Frankfurt' },
  { code: 'SFO', city: 'San Francisco' },
  { code: 'DXB', city: 'Dubai' },
  { code: 'SYD', city: 'Sydney' },
] as const;

const FIRST_NAMES = [
  'Elena', 'Marcus', 'Kenji', 'Claire', 'Tariq', 'Sofia', 'Henrik', 'Priya',
  'Daniel', 'Nadia', 'Lucas', 'Amara', 'Julian', 'Mei', 'Victor', 'Hannah',
  'Mateo', 'Amina', 'Sebastian', 'Yuki', 'Olivia', 'Rohan', 'Camille', 'Noah',
];

const LAST_NAMES = [
  'Vance', 'Takahashi', 'Lindqvist', 'Al-Mansoor', 'Patel', 'Moreau', 'Keller',
  'Sato', 'Mercer', 'Okafor', 'Bergstrom', 'Chen', 'Rossi', 'Kowalski', 'Tanaka',
  'Delgado', 'Sorensen', 'Bhatia', 'Dubois', 'Gallagher', 'Nakamura', 'Fischer',
];

const CARRIERS: Record<ServiceType, string[]> = {
  Flight: ['Swiss International', 'ANA All Nippon', 'Singapore Airlines', 'British Airways', 'Lufthansa', 'Delta One'],
  Hotel: ['Aman Residences', 'Four Seasons Collection', 'Park Hyatt', 'Badrutt Palace', 'The Connaught', 'Raffles'],
  Rail: ['SBB EuroCity Express', 'JR Shinkansen Nozomi', 'Eurostar Premier', 'TGV InOui'],
  'Car Rental': ['Sixt Executive Fleet', 'Hertz Prestige', 'Avis Chauffeur Series'],
  Package: ['TravelSync Global Executive', 'Alpine & City Curated', 'Pacific Rim Multi-Leg'],
};

const CABINS: Record<ServiceType, string[]> = {
  Flight: ['Economy', 'Premium Economy', 'Business', 'First'],
  Hotel: ['Deluxe King', 'Executive Suite', 'Panoramic Terrace', 'Penthouse'],
  Rail: ['Standard Class', 'First Class', 'Panoramic Lounge'],
  'Car Rental': ['Executive Sedan', 'Electric Grand Tourer', 'Luxury SUV'],
  Package: ['Business + 5-Star Suite', 'First Class + Private Transfer', 'Premium Multi-Leg'],
};

const STATUSES: BookingStatus[] = ['Confirmed', 'Confirmed', 'Confirmed', 'Checked In', 'Completed', 'Pending', 'Cancelled'];
const SERVICE_TYPES: ServiceType[] = ['Flight', 'Flight', 'Hotel', 'Package', 'Rail', 'Car Rental'];
const LOYALTY_TIERS: LoyaltyTier[] = ['Standard', 'Silver', 'Gold', 'Platinum'];
const CURRENCIES: CurrencyCode[] = ['USD', 'USD', 'EUR', 'GBP', 'CHF', 'SGD', 'JPY'];

function hashIndex(n: number, salt: number): number {
  let x = (n + 1) * 2654435761 ^ (salt * 1597334677);
  x = ((x >>> 16) ^ x) * 0x45d9f3b;
  x = ((x >>> 16) ^ x) * 0x45d9f3b;
  x = (x >>> 16) ^ x;
  return x >>> 0;
}

function formatPnr(index: number): string {
  const num = 10001 + index;
  return `TS-${num}`;
}

function buildRecord(index: number): SyntheticBookingRecord {
  const h1 = hashIndex(index, 1);
  const h2 = hashIndex(index, 2);
  const h3 = hashIndex(index, 3);
  const h4 = hashIndex(index, 4);
  const h5 = hashIndex(index, 5);

  const first = FIRST_NAMES[h1 % FIRST_NAMES.length];
  const last = LAST_NAMES[h2 % LAST_NAMES.length];
  const customerName = `${first} ${last}`;
  const emailSlug = `${first}.${last}.${100 + (index % 899)}`.toLowerCase().replace(/[^a-z0-9.]/g, '');
  const customerEmail = `${emailSlug}@corporate-travel.example`;

  const serviceType = SERVICE_TYPES[h3 % SERVICE_TYPES.length];
  const originIdx = h1 % HUBS.length;
  let destIdx = h2 % HUBS.length;
  if (destIdx === originIdx) {
    destIdx = (originIdx + 3) % HUBS.length;
  }
  const origin = HUBS[originIdx];
  const destination = HUBS[destIdx];

  const carrierList = CARRIERS[serviceType];
  const cabinList = CABINS[serviceType];
  const carrierOrProperty = carrierList[h4 % carrierList.length];
  const cabinOrTier = cabinList[h5 % cabinList.length];
  const status = STATUSES[(h2 + h4) % STATUSES.length];
  const loyaltyTier = LOYALTY_TIERS[(h1 + h3) % LOYALTY_TIERS.length];
  const currency = CURRENCIES[h5 % CURRENCIES.length];

  const monthOffset = (h3 % 12);
  const dayOffset = 1 + (h4 % 28);
  const year = monthOffset >= 11 ? 2027 : 2026;
  const month = ((monthOffset + 11) % 12) + 1;
  const departureDate = `${year}-${String(month).padStart(2, '0')}-${String(dayOffset).padStart(2, '0')}`;

  const tripLength = serviceType === 'Car Rental' ? 3 : 2 + (h5 % 7);
  const retDateObj = new Date(Date.UTC(year, month - 1, dayOffset + tripLength));
  const returnDate = retDateObj.toISOString().slice(0, 10);

  const passengers = 1 + (h4 % 4);
  const basePrice =
    serviceType === 'Package' ? 4200 :
    serviceType === 'Flight' ? 1450 :
    serviceType === 'Hotel' ? 1100 :
    serviceType === 'Rail' ? 340 : 480;
  const totalAmountCents = Math.round((basePrice + (h5 % 2400)) * passengers * 100);
  const legCount = serviceType === 'Package' ? 4 : serviceType === 'Flight' ? 2 : 1;

  return {
    id: `syn_${10001 + index}`,
    pnrCode: formatPnr(index),
    customerName,
    customerEmail,
    loyaltyTier,
    serviceType,
    originCode: origin.code,
    destinationCode: destination.code,
    originCity: origin.city,
    destinationCity: destination.city,
    carrierOrProperty,
    cabinOrTier,
    departureDate,
    returnDate,
    passengers,
    totalAmountCents,
    currency,
    status,
    legCount,
    documentKey: `itineraries/${year}/${formatPnr(index).toLowerCase()}.pdf`,
  };
}

class SyntheticCatalogEngine {
  private readonly records: SyntheticBookingRecord[];
  private readonly byPnr: Map<string, SyntheticBookingRecord>;
  private readonly cachedStats: Omit<CatalogStatsResponse, 'queryTimeMs'>;
  private readonly events: BookingEventRecord[];

  constructor() {
    this.records = new Array<SyntheticBookingRecord>(TOTAL_SYNTHETIC_RECORDS);
    this.byPnr = new Map<string, SyntheticBookingRecord>();

    const serviceTotals = new Map<ServiceType, { count: number; volumeUsd: number }>();
    const hubTotals = new Map<string, { code: string; city: string; outbound: number; inbound: number; volumeUsd: number }>();
    const monthTotals = new Map<string, { month: string; bookings: number; revenueUsd: number }>();

    for (const st of ['Flight', 'Hotel', 'Rail', 'Car Rental', 'Package'] as ServiceType[]) {
      serviceTotals.set(st, { count: 0, volumeUsd: 0 });
    }
    for (const h of HUBS) {
      hubTotals.set(h.code, { code: h.code, city: h.city, outbound: 0, inbound: 0, volumeUsd: 0 });
    }

    let confirmedCount = 0;
    let checkedInCount = 0;
    let pendingCount = 0;
    let completedCount = 0;
    let cancelledCount = 0;
    let totalVolumeUsd = 0;

    for (let i = 0; i < TOTAL_SYNTHETIC_RECORDS; i++) {
      const rec = buildRecord(i);
      this.records[i] = rec;
      this.byPnr.set(rec.pnrCode, rec);

      const usdValue = Math.round(rec.totalAmountCents / 100);
      totalVolumeUsd += usdValue;

      if (rec.status === 'Confirmed') confirmedCount++;
      else if (rec.status === 'Checked In') checkedInCount++;
      else if (rec.status === 'Pending') pendingCount++;
      else if (rec.status === 'Completed') completedCount++;
      else if (rec.status === 'Cancelled') cancelledCount++;

      const stEntry = serviceTotals.get(rec.serviceType)!;
      stEntry.count++;
      stEntry.volumeUsd += usdValue;

      const origHub = hubTotals.get(rec.originCode);
      if (origHub) {
        origHub.outbound++;
        origHub.volumeUsd += usdValue;
      }
      const destHub = hubTotals.get(rec.destinationCode);
      if (destHub) {
        destHub.inbound++;
      }

      const monthKey = rec.departureDate.slice(0, 7);
      const mEntry = monthTotals.get(monthKey) ?? { month: monthKey, bookings: 0, revenueUsd: 0 };
      mEntry.bookings++;
      mEntry.revenueUsd += usdValue;
      monthTotals.set(monthKey, mEntry);
    }

    this.cachedStats = {
      totalBookings: TOTAL_SYNTHETIC_RECORDS,
      confirmedCount,
      checkedInCount,
      pendingCount,
      completedCount,
      cancelledCount,
      totalVolumeUsd,
      avgBookingUsd: Math.round(totalVolumeUsd / TOTAL_SYNTHETIC_RECORDS),
      byServiceType: Array.from(serviceTotals.entries()).map(([serviceType, data]) => ({
        serviceType,
        count: data.count,
        volumeUsd: data.volumeUsd,
      })),
      byHub: Array.from(hubTotals.values()).sort((a, b) => b.outbound - a.outbound),
      monthlyTrend: Array.from(monthTotals.values()).sort((a, b) => a.month.localeCompare(b.month)),
    };

    this.events = [
      {
        id: 'evt_101',
        eventType: 'CheckInCompleted',
        pnrCode: 'TS-25480',
        summary: 'Passenger checked in for JFK → HND Executive Flight',
        actor: 'TravelSync Dispatch',
        timestamp: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
      },
      {
        id: 'evt_102',
        eventType: 'ReservationConfirmed',
        pnrCode: 'TS-25474',
        summary: 'Confirmed multi-leg Alpine Rail + Zurich Suite reservation',
        actor: 'TravelSync Desk',
        timestamp: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
      },
      {
        id: 'evt_103',
        eventType: 'ItineraryUpdated',
        pnrCode: 'TS-25461',
        summary: 'Updated gate assignment to Terminal 5 Gate B14 at LHR',
        actor: 'Operations Queue',
        timestamp: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
      },
    ];
  }

  public query(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    serviceType?: string;
    hub?: string;
    sortBy?: string;
    sortDir?: string;
  }): CatalogQueryResponse {
    const start = performance.now();
    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.min(100, Math.max(5, Number(params.pageSize) || 20));
    const search = (params.search || '').trim().toLowerCase();
    const status = (params.status || '').trim();
    const serviceType = (params.serviceType || '').trim();
    const hub = (params.hub || '').trim().toUpperCase();
    const sortBy = params.sortBy || 'pnrCode';
    const sortDir = params.sortDir === 'asc' ? 1 : -1;

    const filtered: SyntheticBookingRecord[] = [];
    for (let i = this.records.length - 1; i >= 0; i--) {
      const rec = this.records[i];
      if (status && status !== 'All' && rec.status !== status) continue;
      if (serviceType && serviceType !== 'All' && rec.serviceType !== serviceType) continue;
      if (hub && hub !== 'ALL' && rec.originCode !== hub && rec.destinationCode !== hub) continue;
      if (search) {
        const matches =
          rec.pnrCode.toLowerCase().includes(search) ||
          rec.customerName.toLowerCase().includes(search) ||
          rec.originCode.toLowerCase().includes(search) ||
          rec.destinationCode.toLowerCase().includes(search) ||
          rec.originCity.toLowerCase().includes(search) ||
          rec.destinationCity.toLowerCase().includes(search) ||
          rec.carrierOrProperty.toLowerCase().includes(search);
        if (!matches) continue;
      }
      filtered.push(rec);
    }

    if (sortBy === 'totalAmountCents') {
      filtered.sort((a, b) => (a.totalAmountCents - b.totalAmountCents) * sortDir);
    } else if (sortBy === 'departureDate') {
      filtered.sort((a, b) => a.departureDate.localeCompare(b.departureDate) * sortDir);
    } else if (sortBy === 'customerName') {
      filtered.sort((a, b) => a.customerName.localeCompare(b.customerName) * sortDir);
    } else if (sortDir === 1) {
      filtered.reverse();
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * pageSize;
    const items = filtered.slice(offset, offset + pageSize);
    const queryTimeMs = Number((performance.now() - start).toFixed(2));

    return {
      items,
      total,
      page: safePage,
      pageSize,
      totalPages,
      queryTimeMs,
    };
  }

  public getByPnr(pnr: string): SyntheticBookingRecord | null {
    const rec = this.byPnr.get(pnr.toUpperCase());
    if (!rec) return null;
    const legStatus: LegStatus =
      rec.status === 'Completed' ? 'Completed' :
      rec.status === 'Cancelled' ? 'Cancelled' :
      rec.status === 'Checked In' ? 'Boarding' : 'Scheduled';

    const legs: SyntheticLeg[] = [
      {
        sequence: 1,
        legType: rec.serviceType === 'Rail' ? 'Rail' : rec.serviceType === 'Hotel' ? 'Hotel' : 'Flight',
        providerCode: rec.carrierOrProperty.slice(0, 12).toUpperCase(),
        referenceNumber: `${rec.originCode}-${rec.pnrCode.replace('TS-', '')}`,
        origin: `${rec.originCity} (${rec.originCode})`,
        destination: `${rec.destinationCity} (${rec.destinationCode})`,
        startTime: `${rec.departureDate} 08:40`,
        endTime: `${rec.departureDate} 16:15`,
        terminalOrGate: rec.serviceType === 'Rail' ? 'Track 4' : 'Terminal 3 · Gate B12',
        seatOrRoom: rec.serviceType === 'Hotel' ? 'Suite 804' : 'Seat 4A',
        status: legStatus,
      },
    ];

    if (rec.legCount >= 2) {
      legs.push({
        sequence: 2,
        legType: 'Transfer',
        providerCode: 'TS CHAUFFEUR',
        referenceNumber: `TR-${rec.pnrCode.replace('TS-', '')}`,
        origin: `${rec.destinationCode} Arrivals Hall`,
        destination: `${rec.destinationCity} City Center`,
        startTime: `${rec.departureDate} 16:45`,
        endTime: `${rec.departureDate} 17:20`,
        terminalOrGate: 'Curbside Zone 2',
        seatOrRoom: 'Executive Sedan',
        status: legStatus,
      });
    }

    if (rec.legCount >= 3) {
      legs.push({
        sequence: 3,
        legType: 'Hotel',
        providerCode: 'PARTNER HOTEL',
        referenceNumber: `HT-${rec.pnrCode.replace('TS-', '')}`,
        origin: `${rec.destinationCity} Residence`,
        destination: `${rec.destinationCity} Residence`,
        startTime: `${rec.departureDate} 17:30`,
        endTime: `${rec.returnDate} 11:00`,
        terminalOrGate: 'Priority Check-In',
        seatOrRoom: 'Deluxe Suite 1202',
        status: legStatus,
      });
      legs.push({
        sequence: 4,
        legType: 'Flight',
        providerCode: rec.carrierOrProperty.slice(0, 12).toUpperCase(),
        referenceNumber: `${rec.destinationCode}-${rec.pnrCode.replace('TS-', '')}R`,
        origin: `${rec.destinationCity} (${rec.destinationCode})`,
        destination: `${rec.originCity} (${rec.originCode})`,
        startTime: `${rec.returnDate} 14:10`,
        endTime: `${rec.returnDate} 20:55`,
        terminalOrGate: 'Terminal 1 · Gate A8',
        seatOrRoom: 'Seat 4A',
        status: legStatus === 'Boarding' ? 'Scheduled' : legStatus,
      });
    }

    return {
      ...rec,
      legs,
    };
  }

  public getStats(): CatalogStatsResponse {
    const start = performance.now();
    const queryTimeMs = Number((performance.now() - start).toFixed(2));
    return {
      ...this.cachedStats,
      queryTimeMs,
    };
  }

  public getFeaturedRoutes(): FeaturedRoute[] {
    return [
      {
        id: 'route_tokyo',
        originCode: 'SFO',
        originCity: 'San Francisco',
        destinationCode: 'HND',
        destinationCity: 'Tokyo Haneda',
        serviceType: 'Package',
        carrierOrProperty: 'ANA All Nippon + Aman Tokyo',
        cabinOrTier: 'Business + Panoramic Suite',
        durationLabel: '11h 15m flight · 5 nights',
        typicalFareUsd: 6850,
        imageKey: 'tokyo',
        highlights: 'Nonstop transpacific Business Class with private airport transfer and Tokyo Bay suite.',
      },
      {
        id: 'route_zurich',
        originCode: 'CDG',
        originCity: 'Paris',
        destinationCode: 'ZRH',
        destinationCity: 'Zurich & Alps',
        serviceType: 'Rail',
        carrierOrProperty: 'SBB EuroCity Express',
        cabinOrTier: 'First Class Panoramic',
        durationLabel: '4h 04m high-speed rail',
        typicalFareUsd: 490,
        imageKey: 'zurich',
        highlights: 'City-center to alpine rail connection with reserved panoramic lounge seating.',
      },
      {
        id: 'route_london',
        originCode: 'JFK',
        originCity: 'New York',
        destinationCode: 'LHR',
        destinationCity: 'London Heathrow',
        serviceType: 'Flight',
        carrierOrProperty: 'British Airways Club Suite',
        cabinOrTier: 'Business',
        durationLabel: '6h 55m transatlantic',
        typicalFareUsd: 3420,
        imageKey: 'london',
        highlights: 'Direct overnight crossing with fast-track Terminal 5 arrival lounge access.',
      },
      {
        id: 'route_singapore',
        originCode: 'LHR',
        originCity: 'London',
        destinationCode: 'SIN',
        destinationCity: 'Singapore',
        serviceType: 'Package',
        carrierOrProperty: 'Singapore Airlines + Raffles',
        cabinOrTier: 'First Class + Heritage Suite',
        durationLabel: '13h 10m flight · 4 nights',
        typicalFareUsd: 8900,
        imageKey: 'singapore',
        highlights: 'Flagship A350/777 cabin service paired with Marina waterfront suite accommodations.',
      },
    ];
  }

  public listEvents(): BookingEventRecord[] {
    return this.events.slice(0, 30);
  }

  public addEvent(input: Omit<BookingEventRecord, 'id' | 'timestamp'>): BookingEventRecord {
    const evt: BookingEventRecord = {
      ...input,
      id: `evt_${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    this.events.unshift(evt);
    if (this.events.length > 50) {
      this.events.length = 50;
    }
    return evt;
  }
}

export const catalogEngine = new SyntheticCatalogEngine();
