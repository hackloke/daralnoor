/**
 * Phase 0 Security Test Specification for Dar Al-Noor Firestore Rules.
 * Verifies all "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: { uid: string; emailVerified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on User Profile',
    operation: 'create',
    path: '/users/user_1',
    actor: { uid: 'user_1', emailVerified: true },
    payload: {
      uid: 'user_1',
      displayName: 'Amina Hassan',
      email: 'amina@example.com',
      phone: '',
      street: '',
      city: '',
      postalCode: '',
      country: '',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidUserProfile() data.keys().hasOnly(...)',
  },
  {
    id: 2,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/user_1',
    actor: { uid: 'user_2', emailVerified: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(userId) on /users/{userId}',
  },
  {
    id: 3,
    name: 'Blanket User Collection Listing',
    operation: 'list',
    path: '/users',
    actor: { uid: 'user_1', emailVerified: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'allow list: if false on /users/{userId}',
  },
  {
    id: 4,
    name: 'Unverified Email Order Write',
    operation: 'create',
    path: '/orders/order_101',
    actor: { uid: 'user_1', emailVerified: false },
    payload: { userId: 'user_1', status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isVerifiedUser() requires request.auth.token.email_verified == true',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Order Create',
    operation: 'create',
    path: '/orders/order_102',
    actor: { uid: 'user_1', emailVerified: true },
    payload: { userId: 'user_2', orderNumber: 'DAN-102938', status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidOrder() data.userId == request.auth.uid',
  },
  {
    id: 6,
    name: 'Price Tampering / Arithmetic Mismatch',
    operation: 'create',
    path: '/orders/order_103',
    actor: { uid: 'user_1', emailVerified: true },
    payload: {
      userId: 'user_1',
      subtotalCents: 12000,
      shippingCents: 1500,
      taxCents: 960,
      totalCents: 100,
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidOrder() totalCents == subtotalCents + shippingCents + taxCents',
  },
  {
    id: 7,
    name: 'State Shortcutting on Order Create',
    operation: 'create',
    path: '/orders/order_104',
    actor: { uid: 'user_1', emailVerified: true },
    payload: { userId: 'user_1', status: 'delivered' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'allow create requires incoming().status == "confirmed"',
  },
  {
    id: 8,
    name: 'Terminal State Resurrection',
    operation: 'update',
    path: '/orders/order_cancelled',
    actor: { uid: 'user_1', emailVerified: true },
    payload: { status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'existing().status == "confirmed" && incoming().status == "cancelled"',
  },
  {
    id: 9,
    name: 'Immutable Order Field Modification',
    operation: 'update',
    path: '/orders/order_105',
    actor: { uid: 'user_1', emailVerified: true },
    payload: { totalCents: 100, status: 'cancelled' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'affectedKeys().hasOnly(["status", "updatedAt"])',
  },
  {
    id: 10,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/orders/order_106',
    actor: { uid: 'user_1', emailVerified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z', updatedAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == request.time && incoming().updatedAt == request.time',
  },
  {
    id: 11,
    name: 'Orphaned Order Line Item Write',
    operation: 'create',
    path: '/orders/nonexistent_order/items/item_1',
    actor: { uid: 'user_1', emailVerified: true },
    payload: { orderId: 'nonexistent_order', userId: 'user_1' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'existsAfter(/databases/$(database)/documents/orders/$(orderId))',
  },
  {
    id: 12,
    name: 'Resource Poisoning with Oversized ID or String',
    operation: 'create',
    path: `/orders/${'a'.repeat(160)}`,
    actor: { uid: 'user_1', emailVerified: true },
    payload: { shippingStreet: 'x'.repeat(2048) },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(orderId) <= 128 && shippingStreet.size() <= 160',
  },
];
