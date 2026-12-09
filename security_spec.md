# Dar Al-Noor Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity Isolation (PII Protection)**: `users/{userId}` stores private customer PII (email, phone, street address). Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may `get`, `create`, or `update` their own profile. Blanket `list` on `/users` is strictly forbidden.
2. **Order Ownership & Integrity**: Every document in `orders/{orderId}` must have `userId == request.auth.uid`, valid `orderNumber` matching `^DAN-[0-9]{6}$`, arithmetic consistency (`totalCents == subtotalCents + shippingCents + taxCents`), and `createdAt == request.time`.
3. **Terminal State Locking**: Orders start in `status == 'confirmed'`. Owners may only cancel an order while `existing().status == 'confirmed'` (transitioning to `'cancelled'`). Terminal statuses (`'delivered'`, `'cancelled'`) can never be updated again.
4. **Master Gate & Atomicity**: Every line item in `orders/{orderId}/items/{itemId}` can only be created atomically alongside or under an existing parent `orders/{orderId}` owned by `request.auth.uid` (verified via `existsAfter` and `getAfter`), and `lineTotalCents == unitPriceCents * quantity`. Line items are immutable (`allow update, delete: if false`).
5. **Strict Key & Type Enforcement**: No shadow/ghost fields (e.g., `role`, `isAdmin`, `isVerified`) are accepted on any collection. Every string field enforces explicit `.size()` bounds and every document ID enforces `isValidId()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on User Profile**: Creating `/users/u1` with extra field `{ "isAdmin": true }`. Expected: `PERMISSION_DENIED`.
2. **Cross-User PII Read**: Authenticated user `u2` attempting `get` on `/users/u1`. Expected: `PERMISSION_DENIED`.
3. **Blanket User Listing**: Authenticated user `u1` attempting `list` on `/users`. Expected: `PERMISSION_DENIED`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` creating `/orders/ord1`. Expected: `PERMISSION_DENIED`.
5. **Identity Spoofing on Order Create**: User `u1` creating `/orders/ord1` with `{ "userId": "u2" }`. Expected: `PERMISSION_DENIED`.
6. **Price Tampering / Arithmetic Mismatch**: User `u1` creating `/orders/ord1` with `subtotalCents: 5000, shippingCents: 1000, taxCents: 400, totalCents: 100`. Expected: `PERMISSION_DENIED`.
7. **State Shortcutting on Create**: User `u1` creating `/orders/ord1` with `status: "delivered"`. Expected: `PERMISSION_DENIED`.
8. **Terminal State Resurrection**: User `u1` updating a `"cancelled"` order back to `"confirmed"`. Expected: `PERMISSION_DENIED`.
9. **Immutable Field Modification**: User `u1` updating `totalCents` or `shippingStreet` on an existing order. Expected: `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: User `u1` creating `/orders/ord1` with a past client-supplied `createdAt` instead of `request.time`. Expected: `PERMISSION_DENIED`.
11. **Orphaned Order Line Item**: User `u1` creating `/orders/nonexistent/items/item1` without an atomic parent order document. Expected: `PERMISSION_DENIED`.
12. **Resource Poisoning / Oversized ID or String**: User `u1` writing to `/orders/${'a'.repeat(200)}` or submitting a 10KB `shippingStreet`. Expected: `PERMISSION_DENIED`.
