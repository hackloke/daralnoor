import {
  collection,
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
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  BLUEPRINT_LIMITS,
  calculateShippingCents,
  calculateTaxCents,
  generateOrderNumber,
  sanitizeField,
} from './validation';
import type {
  CartItem,
  OrderLineItemRecord,
  OrderRecord,
  PaymentMethod,
  ShippingDetails,
} from '../types/store';

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (val && typeof val === 'object' && 'seconds' in val) {
    return Number((val as { seconds: number }).seconds) * 1000;
  }
  return Date.now();
}

export async function fetchUserProfile(uid: string): Promise<ShippingDetails | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      displayName: String(data.displayName || ''),
      email: String(data.email || ''),
      phone: String(data.phone || ''),
      street: String(data.street || ''),
      city: String(data.city || ''),
      postalCode: String(data.postalCode || ''),
      country: String(data.country || ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertUserProfile(
  uid: string,
  profile: ShippingDetails
): Promise<void> {
  const path = `users/${uid}`;
  const clean = {
    displayName: sanitizeField(profile.displayName || 'Customer', BLUEPRINT_LIMITS.displayNameMax) || 'Customer',
    email: sanitizeField(profile.email, BLUEPRINT_LIMITS.emailMax),
    phone: sanitizeField(profile.phone, BLUEPRINT_LIMITS.phoneMax),
    street: sanitizeField(profile.street, BLUEPRINT_LIMITS.streetMax),
    city: sanitizeField(profile.city, BLUEPRINT_LIMITS.cityMax),
    postalCode: sanitizeField(profile.postalCode, BLUEPRINT_LIMITS.postalCodeMax),
    country: sanitizeField(profile.country, BLUEPRINT_LIMITS.countryMax),
  };

  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface PlaceOrderInput {
  uid: string;
  items: CartItem[];
  shipping: ShippingDetails;
  paymentMethod: PaymentMethod;
  cardLast4: string;
  saveAddressToProfile: boolean;
}

export async function placeOrder(input: PlaceOrderInput): Promise<{
  order: OrderRecord;
  lineItems: OrderLineItemRecord[];
}> {
  const { uid, items, shipping, paymentMethod, cardLast4, saveAddressToProfile } = input;
  const orderRef = doc(collection(db, 'orders'));
  const orderId = orderRef.id;
  const orderNumber = generateOrderNumber();

  const subtotalCents = items.reduce(
    (sum, item) => sum + item.product.priceCents * item.quantity,
    0
  );
  const shippingCents = calculateShippingCents(subtotalCents);
  const taxCents = calculateTaxCents(subtotalCents);
  const totalCents = subtotalCents + shippingCents + taxCents;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const sanitizedShipping = {
    shippingName: sanitizeField(shipping.displayName, BLUEPRINT_LIMITS.displayNameMax),
    shippingEmail: sanitizeField(shipping.email, BLUEPRINT_LIMITS.emailMax),
    shippingPhone: sanitizeField(shipping.phone, BLUEPRINT_LIMITS.phoneMax),
    shippingStreet: sanitizeField(shipping.street, BLUEPRINT_LIMITS.streetMax),
    shippingCity: sanitizeField(shipping.city, BLUEPRINT_LIMITS.cityMax),
    shippingPostalCode: sanitizeField(shipping.postalCode, BLUEPRINT_LIMITS.postalCodeMax),
    shippingCountry: sanitizeField(shipping.country, BLUEPRINT_LIMITS.countryMax),
  };

  const normalizedLast4 =
    paymentMethod === 'card' ? cardLast4.replace(/\D/g, '').slice(-4) : '';

  const batch = writeBatch(db);

  batch.set(orderRef, {
    orderNumber,
    userId: uid,
    status: 'confirmed',
    subtotalCents,
    shippingCents,
    taxCents,
    totalCents,
    itemCount,
    paymentMethod,
    cardLast4: normalizedLast4,
    ...sanitizedShipping,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const lineItems: OrderLineItemRecord[] = items.map((item, idx) => {
    const itemRef = doc(collection(db, 'orders', orderId, 'items'));
    const unitPriceCents = item.product.priceCents;
    const quantity = Math.min(Math.max(1, item.quantity), BLUEPRINT_LIMITS.maxLineQuantity);
    const lineTotalCents = unitPriceCents * quantity;

    const payload = {
      orderId,
      userId: uid,
      productId: sanitizeField(item.product.id, 64),
      title: sanitizeField(item.product.title, BLUEPRINT_LIMITS.productTitleMax),
      category: item.product.category,
      variant: sanitizeField(item.variant, BLUEPRINT_LIMITS.variantMax),
      unitPriceCents,
      quantity,
      lineTotalCents,
      createdAt: serverTimestamp(),
    };

    batch.set(itemRef, payload);

    return {
      id: itemRef.id || `item_${idx}`,
      orderId,
      userId: uid,
      productId: payload.productId,
      title: payload.title,
      category: payload.category,
      variant: payload.variant,
      unitPriceCents,
      quantity,
      lineTotalCents,
    };
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }

  if (saveAddressToProfile) {
    await upsertUserProfile(uid, shipping);
  }

  const nowMs = Date.now();
  const order: OrderRecord = {
    id: orderId,
    orderNumber,
    userId: uid,
    status: 'confirmed',
    subtotalCents,
    shippingCents,
    taxCents,
    totalCents,
    itemCount,
    paymentMethod,
    cardLast4: normalizedLast4,
    ...sanitizedShipping,
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  };

  return { order, lineItems };
}

export async function fetchUserOrders(uid: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(50)
    );
    const snapshot = await getDocs(q);
    const orders: OrderRecord[] = snapshot.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        orderNumber: String(d.orderNumber || ''),
        userId: String(d.userId || ''),
        status: d.status as OrderRecord['status'],
        subtotalCents: Number(d.subtotalCents || 0),
        shippingCents: Number(d.shippingCents || 0),
        taxCents: Number(d.taxCents || 0),
        totalCents: Number(d.totalCents || 0),
        itemCount: Number(d.itemCount || 0),
        paymentMethod: d.paymentMethod as PaymentMethod,
        cardLast4: String(d.cardLast4 || ''),
        shippingName: String(d.shippingName || ''),
        shippingEmail: String(d.shippingEmail || ''),
        shippingPhone: String(d.shippingPhone || ''),
        shippingStreet: String(d.shippingStreet || ''),
        shippingCity: String(d.shippingCity || ''),
        shippingPostalCode: String(d.shippingPostalCode || ''),
        shippingCountry: String(d.shippingCountry || ''),
        createdAtMs: timestampToMs(d.createdAt),
        updatedAtMs: timestampToMs(d.updatedAt),
      };
    });

    return orders.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOrderLineItems(
  orderId: string,
  uid: string
): Promise<OrderLineItemRecord[]> {
  const path = `orders/${orderId}/items`;
  try {
    const q = query(
      collection(db, 'orders', orderId, 'items'),
      where('userId', '==', uid),
      limit(50)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        orderId: String(d.orderId || orderId),
        userId: String(d.userId || uid),
        productId: String(d.productId || ''),
        title: String(d.title || ''),
        category: d.category as OrderLineItemRecord['category'],
        variant: String(d.variant || ''),
        unitPriceCents: Number(d.unitPriceCents || 0),
        quantity: Number(d.quantity || 1),
        lineTotalCents: Number(d.lineTotalCents || 0),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function cancelUserOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
