/**
 * Phase 0: Dirty Dozen Adversarial Security Test Vectors for TravelSync Firestore Rules.
 * Run against Firebase Emulator Suite when @firebase/rules-unit-testing is configured.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Booking Read',
    operation: 'get',
    path: 'bookings/bk_1001',
    auth: null,
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-Tenant Booking List',
    operation: 'list',
    path: 'bookings',
    auth: { uid: 'user_b', email: 'b@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Customer PII Enumeration',
    operation: 'get',
    path: 'customers/cust_user_a',
    auth: { uid: 'user_b', email: 'b@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Owner Spoofing on Create',
    operation: 'create',
    path: 'bookings/bk_spoof',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user_b', pnrCode: 'TS-999999', status: 'Pending' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Field Injection',
    operation: 'update',
    path: 'bookings/bk_1001',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { status: 'Confirmed', isVerified: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Post-Cancellation Resurrection',
    operation: 'update',
    path: 'bookings/bk_cancelled',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { status: 'Confirmed' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Post-Completion Tampering',
    operation: 'update',
    path: 'bookings/bk_completed',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { totalAmountCents: 100 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphaned Customer Reference',
    operation: 'create',
    path: 'bookings/bk_orphan',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user_a', customerId: 'nonexistent_cust' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Cross-Tenant Customer Hijack',
    operation: 'create',
    path: 'bookings/bk_hijack',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user_a', customerId: 'cust_user_b' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'ID Poisoning (1.5KB Document ID)',
    operation: 'create',
    path: `bookings/${'x'.repeat(1500)}`,
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user_a' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Backdated Timestamp Tampering',
    operation: 'create',
    path: 'bookings/bk_backdate',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user_a', createdAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unverified Email Admin Spoof',
    operation: 'list',
    path: 'users',
    auth: { uid: 'attacker', email: 'piyushnagbansi500@gmail.com', email_verified: false },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
