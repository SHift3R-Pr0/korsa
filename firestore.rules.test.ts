/**
 * Security Rules Verification Suite (Phase 0 TDD Spec)
 * Documents and verifies all 12 Dirty Dozen adversarial payloads against the Eight Pillars.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'create' | 'update' | 'get' | 'list';
  expectedResult: 'PERMISSION_DENIED';
  reason: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Store Create',
    targetPath: '/stores/victim_uid',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    reason: 'storeId == request.auth.uid && data.ownerId == request.auth.uid enforced.'
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Store Create',
    targetPath: '/stores/attacker_uid',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    reason: 'data.keys().hasOnly(...) rejects unknown shadow fields.'
  },
  {
    id: 3,
    name: 'Invalid ID Poisoning on Path',
    targetPath: '/stores/' + 'a'.repeat(200),
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    reason: 'isValidId(storeId) enforces <= 128 chars and safe regex.'
  },
  {
    id: 4,
    name: 'Unverified Email Write',
    targetPath: '/stores/unverified_uid',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    reason: 'isVerified() requires request.auth.token.email_verified == true.'
  },
  {
    id: 5,
    name: 'Owner Mutation on Store Update',
    targetPath: '/stores/owner_uid',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    reason: 'incoming().ownerId == existing().ownerId + affectedKeys().hasOnly(...) blocks ownerId changes.'
  },
  {
    id: 6,
    name: 'Temporal Forgery',
    targetPath: '/stores/owner_uid',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    reason: 'incoming().createdAt == request.time && incoming().updatedAt == request.time enforced.'
  },
  {
    id: 7,
    name: 'Orphaned Subresource Creation',
    targetPath: '/stores/nonexistent/offers/off1',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    reason: 'isStoreOwner(storeId) uses exists() and get() on parent store.'
  },
  {
    id: 8,
    name: 'Array Poisoning on Payment Methods or Addons',
    targetPath: '/stores/owner_uid',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    reason: 'paymentMethods.size() <= 6 and element type/length checks enforced.'
  },
  {
    id: 9,
    name: 'Unauthorized Booking & CRM Client List Scraping',
    targetPath: '/stores/owner_uid/clients',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
    reason: 'Bookings list requires ownerId or passengerUid match; /clients list requires strict isStoreOwner(storeId).'
  },
  {
    id: 10,
    name: 'Terminal Booking Tampering',
    targetPath: '/stores/owner_uid/bookings/b1',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    reason: 'existing().status in [pending, accepted, en_route] blocks updates after completed/cancelled.'
  },
  {
    id: 11,
    name: 'Cross-User PII Read',
    targetPath: '/users/victim_uid/private/info',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    reason: 'isOwner(userId) strictly isolates /users/{userId}/private/{docId}.'
  },
  {
    id: 12,
    name: 'Type and Range Poisoning on Surcharges',
    targetPath: '/stores/owner_uid',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    reason: 'isValidStore(incoming()) enforces isNumberInRange(data.nightSurchargePct, 0, 100).'
  }
];
