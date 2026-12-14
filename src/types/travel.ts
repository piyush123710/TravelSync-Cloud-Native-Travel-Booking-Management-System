export type BookingStatus = 'Pending' | 'Confirmed' | 'Checked In' | 'Completed' | 'Cancelled';
export type ServiceType = 'Flight' | 'Hotel' | 'Rail' | 'Car Rental' | 'Package';
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CHF' | 'SGD';
export type LoyaltyTier = 'Standard' | 'Silver' | 'Gold' | 'Platinum';
export type CabinPreference = 'Economy' | 'Premium Economy' | 'Business' | 'First';
export type LegType = 'Flight' | 'Rail' | 'Hotel' | 'Transfer';
export type LegStatus = 'Scheduled' | 'Boarding' | 'Completed' | 'Cancelled';

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  loyaltyTier: LoyaltyTier;
  homeAirport: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomerRecord {
  id: string;
  ownerId: string;
  fullName: string;
  email: string;
  phone: string;
  loyaltyTier: LoyaltyTier;
  preferredCabin: CabinPreference;
  passportVerified: boolean;
  homeAirport: string;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BookingRecord {
  id: string;
  ownerId: string;
  pnrCode: string;
  customerId: string;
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
  status: BookingStatus;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ItineraryLegRecord {
  id: string;
  ownerId: string;
  bookingId: string;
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
  status: LegStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface SyntheticLeg {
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
  status: LegStatus;
}

export interface SyntheticBookingRecord {
  id: string;
  pnrCode: string;
  customerName: string;
  customerEmail: string;
  loyaltyTier: LoyaltyTier;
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
  status: BookingStatus;
  legCount: number;
  documentKey: string;
  legs?: SyntheticLeg[];
}

export interface CatalogQueryResponse {
  items: SyntheticBookingRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  queryTimeMs: number;
}

export interface CatalogStatsResponse {
  totalBookings: number;
  confirmedCount: number;
  checkedInCount: number;
  pendingCount: number;
  completedCount: number;
  cancelledCount: number;
  totalVolumeUsd: number;
  avgBookingUsd: number;
  byServiceType: Array<{ serviceType: ServiceType; count: number; volumeUsd: number }>;
  byHub: Array<{ code: string; city: string; outbound: number; inbound: number; volumeUsd: number }>;
  monthlyTrend: Array<{ month: string; bookings: number; revenueUsd: number }>;
  queryTimeMs: number;
}

export interface FeaturedRoute {
  id: string;
  originCode: string;
  originCity: string;
  destinationCode: string;
  destinationCity: string;
  serviceType: ServiceType;
  carrierOrProperty: string;
  cabinOrTier: string;
  durationLabel: string;
  typicalFareUsd: number;
  imageKey: 'tokyo' | 'zurich' | 'london' | 'singapore';
  highlights: string;
}

export interface BookingEventRecord {
  id: string;
  eventType: 'BookingCreated' | 'ReservationConfirmed' | 'CheckInCompleted' | 'ItineraryUpdated' | 'ReservationCancelled';
  pnrCode: string;
  summary: string;
  actor: string;
  timestamp: string;
}
