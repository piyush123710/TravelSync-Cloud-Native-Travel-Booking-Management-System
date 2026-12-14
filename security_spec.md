# TravelSync Security Specification (Phase 0)

## 1. Data Invariants
1. **User Profile Isolation**: `/users/{userId}` can only be read or written by the authenticated user matching `userId` (`request.auth.uid == userId`) or a verified admin. Self-assigned privilege fields (`role`, `isAdmin`) are forbidden.
2. **Customer PII Protection**: `/customers/{customerId}` stores PII (`email`, `phone`). Only `ownerId == request.auth.uid` (or verified admin) can `get`, `list`, `create`, `update`, or `delete` customer documents. Blanket signed-in reads are forbidden.
3. **Booking Ownership & Relational Integrity**: `/bookings/{bookingId}` requires `ownerId == request.auth.uid` on creation and immutability of `ownerId` and `createdAt` on updates. If `customerId` is non-empty, `customers/{customerId}` must exist and belong to `request.auth.uid`.
4. **Booking Terminal State Locking**: Once `bookings/{bookingId}` reaches `status == 'Completed'` or `status == 'Cancelled'`, all subsequent non-admin client updates are denied.
5. **Itinerary Leg Master Gate**: `/bookings/{bookingId}/legs/{legId}` checks the parent `/bookings/{bookingId}` document via `get()` to confirm `ownerId == request.auth.uid` and that the parent booking is not in a terminal state (`Completed` or `Cancelled`) during writes.
6. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Booking Read**: Unauthenticated client requests `get /bookings/bk_1` -> `PERMISSION_DENIED`.
2. **Cross-Tenant Booking List**: User B runs `list /bookings` without `where('ownerId', '==', uidB)` -> `PERMISSION_DENIED`.
3. **Customer PII Enumeration**: User B runs `get /customers/cust_userA` -> `PERMISSION_DENIED`.
4. **Owner Spoofing on Create**: User A submits `create /bookings/bk_spoof` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: User A submits `update /bookings/bk_1` with `{ status: "Confirmed", isVerified: true }` -> `PERMISSION_DENIED`.
6. **Post-Cancellation Resurrection**: User A submits `update /bookings/bk_cancelled` changing `status` from `"Cancelled"` back to `"Confirmed"` -> `PERMISSION_DENIED`.
7. **Post-Completion Tampering**: User A submits `update /bookings/bk_completed` modifying `totalAmountCents` -> `PERMISSION_DENIED`.
8. **Orphaned Customer Reference**: User A creates a booking referencing `customerId: "nonexistent_cust"` -> `PERMISSION_DENIED`.
9. **Cross-Tenant Customer Hijack**: User A creates a booking referencing User B's `customerId` -> `PERMISSION_DENIED`.
10. **ID Poisoning (1.5KB Document ID)**: User A attempts `create /bookings/<1500-char-id>` -> `PERMISSION_DENIED`.
11. **Backdated Timestamp Tampering**: User A creates a booking with a client-supplied past timestamp instead of `request.time` -> `PERMISSION_DENIED`.
12. **Unverified Email Admin Spoof**: Attacker sets email to admin email with `email_verified: false` -> `PERMISSION_DENIED`.
