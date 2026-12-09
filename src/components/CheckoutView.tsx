import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ProductMedia } from './ProductMedia';
import { STORE_CONTACTS } from '../data/products';
import { placeOrder } from '../lib/storeService';
import {
  BLUEPRINT_LIMITS,
  calculateShippingCents,
  calculateTaxCents,
  formatCurrency,
  validateCardInput,
  validateShippingForm,
  type ValidationErrors,
} from '../lib/validation';
import type {
  CartItem,
  OrderLineItemRecord,
  OrderRecord,
  PaymentMethod,
  ShippingDetails,
} from '../types/store';

interface CheckoutViewProps {
  user: User | null;
  authReady: boolean;
  savedProfile: ShippingDetails | null;
  items: CartItem[];
  onSignIn: () => Promise<void>;
  onBackToStore: () => void;
  onOrderComplete: (
    order: OrderRecord,
    lineItems: OrderLineItemRecord[],
    updatedProfile: ShippingDetails | null
  ) => void;
  onViewOrderHistory: () => void;
}

export function CheckoutView({
  user,
  authReady,
  savedProfile,
  items,
  onSignIn,
  onBackToStore,
  onOrderComplete,
  onViewOrderHistory,
}: CheckoutViewProps) {
  const [shipping, setShipping] = useState<ShippingDetails>({
    displayName: savedProfile?.displayName || user?.displayName || '',
    email: savedProfile?.email || user?.email || '',
    phone: savedProfile?.phone || '',
    street: savedProfile?.street || '',
    city: savedProfile?.city || '',
    postalCode: savedProfile?.postalCode || '',
    country: savedProfile?.country || 'Nigeria',
  });
  const [saveAddress, setSaveAddress] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [confirmedReceipt, setConfirmedReceipt] = useState<{
    order: OrderRecord;
    lineItems: OrderLineItemRecord[];
  } | null>(null);

  useEffect(() => {
    setShipping((prev) => ({
      displayName:
        prev.displayName || savedProfile?.displayName || user?.displayName || '',
      email: prev.email || savedProfile?.email || user?.email || '',
      phone: prev.phone || savedProfile?.phone || '',
      street: prev.street || savedProfile?.street || '',
      city: prev.city || savedProfile?.city || '',
      postalCode: prev.postalCode || savedProfile?.postalCode || '',
      country: prev.country || savedProfile?.country || 'Nigeria',
    }));
  }, [savedProfile, user]);

  const subtotalCents = items.reduce(
    (sum, item) => sum + item.product.priceCents * item.quantity,
    0
  );
  const shippingCents = calculateShippingCents(subtotalCents);
  const taxCents = calculateTaxCents(subtotalCents);
  const totalCents = subtotalCents + shippingCents + taxCents;

  const formatCardNumberInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiryInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  };

  const handleSignInClick = async () => {
    setSigningIn(true);
    setSubmitError('');
    try {
      await onSignIn();
    } catch {
      setSubmitError('Sign-in was cancelled or blocked. Please try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!user) {
      setSubmitError('Please sign in with Google to complete and record your order.');
      return;
    }

    if (items.length === 0) {
      setSubmitError('Your shopping bag is empty.');
      return;
    }

    const shippingErrors = validateShippingForm(shipping);
    const cardErrors =
      paymentMethod === 'card'
        ? validateCardInput(cardNumber, cardExpiry, cardCvc)
        : {};
    const combinedErrors = { ...shippingErrors, ...cardErrors };

    if (Object.keys(combinedErrors).length > 0) {
      setErrors(combinedErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const cardLast4 =
        paymentMethod === 'card'
          ? cardNumber.replace(/\D/g, '').slice(-4)
          : '';

      const result = await placeOrder({
        uid: user.uid,
        items,
        shipping,
        paymentMethod,
        cardLast4,
        saveAddressToProfile: saveAddress,
      });

      setConfirmedReceipt(result);
      onOrderComplete(
        result.order,
        result.lineItems,
        saveAddress ? shipping : null
      );
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Unable to complete checkout right now.';
      if (msg.includes('Quota exceeded')) {
        setSubmitError(
          'Daily database quota reached. Please try again after midnight Pacific.'
        );
      } else {
        setSubmitError(
          'We could not process your order right now. Please verify your details and try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Post-Order Confirmation Receipt
  if (confirmedReceipt) {
    const { order, lineItems } = confirmedReceipt;
    return (
      <section className="max-w-3xl mx-auto px-6 py-12 md:py-16">
        <div className="bg-white border border-[#E2E6E3] p-8 md:p-10">
          <div className="flex items-start gap-4 pb-6 border-b border-[#E2E6E3]">
            <CheckCircle2
              className="w-7 h-7 text-[#14533C] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs text-[#14533C] font-medium mb-1">
                Order #{order.orderNumber} Confirmed — Preparing Shipment
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#141A18]">
                Thank you for your order, {order.shippingName}
              </h1>
              <p className="text-sm text-[#55615C] mt-2 leading-relaxed">
                Your order has been saved to your account history. A dispatch summary is recorded for{' '}
                <span className="text-[#141A18] font-medium">{order.shippingEmail}</span>.
              </p>
            </div>
          </div>

          {/* Itemized Receipt */}
          <div className="py-6 border-b border-[#E2E6E3]">
            <h2 className="font-display text-xl font-semibold text-[#141A18] mb-4">
              Order Summary
            </h2>
            <ul className="divide-y divide-[#E2E6E3]/80">
              {lineItems.map((item) => (
                <li
                  key={item.id}
                  className="py-3 flex items-baseline justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-medium text-[#141A18]">{item.title}</p>
                    <p className="text-xs text-[#55615C] mt-0.5">
                      {item.variant} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-[#141A18] shrink-0">
                    {formatCurrency(item.lineTotalCents)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Totals & Shipping Details */}
          <div className="py-6 grid grid-cols-1 md:grid-cols-2 gap-8 border-b border-[#E2E6E3] text-sm">
            <div>
              <h3 className="font-sans text-xs font-semibold text-[#141A18] mb-2">
                Delivery Destination
              </h3>
              <p className="text-[#55615C] leading-relaxed">
                {order.shippingName}
                <br />
                {order.shippingStreet}
                <br />
                {order.shippingCity}, {order.shippingPostalCode}
                <br />
                {order.shippingCountry}
                <br />
                {order.shippingPhone}
              </p>
              <p className="text-xs text-[#55615C] mt-3">
                Payment:{' '}
                <span className="text-[#141A18] font-medium">
                  {order.paymentMethod === 'card'
                    ? `Card ending •••• ${order.cardLast4}`
                    : 'Cash on Delivery (pay upon receipt)'}
                </span>
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-[#55615C]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#141A18]">
                  {formatCurrency(order.subtotalCents)}
                </span>
              </div>
              <div className="flex justify-between text-[#55615C]">
                <span>Insured Shipping</span>
                <span className="font-mono tabular-nums text-[#141A18]">
                  {order.shippingCents === 0
                    ? 'Complimentary'
                    : formatCurrency(order.shippingCents)}
                </span>
              </div>
              <div className="flex justify-between text-[#55615C]">
                <span>VAT (7.5%)</span>
                <span className="font-mono tabular-nums text-[#141A18]">
                  {formatCurrency(order.taxCents)}
                </span>
              </div>
              <div className="pt-2.5 border-t border-[#E2E6E3] flex justify-between font-semibold text-[#141A18]">
                <span>Total Paid</span>
                <span className="font-mono text-base tabular-nums">
                  {formatCurrency(order.totalCents)}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onViewOrderHistory}
                className="px-5 py-2.5 bg-[#14533C] text-white text-sm font-medium hover:bg-[#0E3D2C] transition-colors whitespace-nowrap"
              >
                View Order History
              </button>
              <button
                type="button"
                onClick={onBackToStore}
                className="px-5 py-2.5 border border-[#E2E6E3] bg-white text-[#141A18] text-sm font-medium hover:border-[#9CA8A2] transition-colors whitespace-nowrap"
              >
                Continue Shopping
              </button>
            </div>
            <p className="text-xs text-[#55615C]">
              Order support:{' '}
              {STORE_CONTACTS.map((c, i) => (
                <span key={c.raw}>
                  {i > 0 && ' · '}
                  <a
                    href={c.href}
                    className="font-mono text-[#141A18] hover:text-[#14533C] underline-offset-2 hover:underline"
                  >
                    {c.display}
                  </a>
                </span>
              ))}
            </p>
          </div>
        </div>
      </section>
    );
  }

  // Empty Bag Guard
  if (items.length === 0) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-16 text-center">
        <div className="bg-white border border-[#E2E6E3] p-10">
          <h1 className="font-display text-3xl font-semibold text-[#141A18] mb-3">
            Your shopping bag is empty
          </h1>
          <p className="text-sm text-[#55615C] mb-6">
            Add books, Islamic materials, or modest clothing to proceed to checkout.
          </p>
          <button
            type="button"
            onClick={onBackToStore}
            className="px-5 py-2.5 bg-[#14533C] text-white text-sm font-medium hover:bg-[#0E3D2C] transition-colors whitespace-nowrap"
          >
            Return to Catalog
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 md:py-14">
      <button
        type="button"
        onClick={onBackToStore}
        className="inline-flex items-center gap-2 text-sm text-[#55615C] hover:text-[#141A18] transition-colors mb-8 whitespace-nowrap"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Return to Store</span>
      </button>

      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2E6E3]">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#141A18]">
            Secure Checkout
          </h1>
          <p className="text-sm text-[#55615C] mt-1">
            Encrypted session · Orders automatically archived in your account history
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs text-[#14533C] font-medium">
          <Lock className="w-4 h-4" aria-hidden="true" />
          <span>Verified Customer Checkout</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Customer Auth + Shipping + Payment */}
        <div className="lg:col-span-7 space-y-8">
          {/* Account Sign-In Gate */}
          <div className="bg-white border border-[#E2E6E3] p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#141A18]">
                  1. Customer Account
                </h2>
                {!authReady ? (
                  <p className="text-sm text-[#55615C] mt-1">
                    Verifying session status...
                  </p>
                ) : user ? (
                  <p className="text-sm text-[#55615C] mt-1">
                    Signed in as{' '}
                    <span className="text-[#141A18] font-medium">
                      {user.displayName || user.email}
                    </span>{' '}
                    ({user.email})
                  </p>
                ) : (
                  <p className="text-sm text-[#55615C] mt-1">
                    Sign in with Google to link this order to your personal order history and receipts.
                  </p>
                )}
              </div>

              {authReady && !user && (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleSignInClick}
                  className="px-5 py-2.5 bg-[#14533C] text-white text-sm font-medium hover:bg-[#0E3D2C] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                >
                  {signingIn ? 'Signing in...' : 'Sign in with Google'}
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmitOrder} className="space-y-8" noValidate>
            {/* Shipping Details */}
            <div className="bg-white border border-[#E2E6E3] p-6 space-y-5">
              <h2 className="font-display text-xl font-semibold text-[#141A18]">
                2. Shipping Address
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-medium text-[#141A18] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.displayNameMax}
                    value={shipping.displayName}
                    onChange={(e) =>
                      setShipping((s) => ({ ...s, displayName: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
                    placeholder="Amina Al-Mansoor"
                  />
                  {errors.displayName && (
                    <p className="text-xs text-[#991B1B] mt-1">
                      {errors.displayName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-email"
                    className="block text-xs font-medium text-[#141A18] mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    maxLength={BLUEPRINT_LIMITS.emailMax}
                    value={shipping.email}
                    onChange={(e) =>
                      setShipping((s) => ({ ...s, email: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
                    placeholder="amina@example.com"
                  />
                  {errors.email && (
                    <p className="text-xs text-[#991B1B] mt-1">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block text-xs font-medium text-[#141A18] mb-1.5"
                  >
                    Phone Number
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    maxLength={BLUEPRINT_LIMITS.phoneMax}
                    value={shipping.phone}
                    onChange={(e) =>
                      setShipping((s) => ({ ...s, phone: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
                    placeholder="+234 916 256 5122"
                  />
                  {errors.phone && (
                    <p className="text-xs text-[#991B1B] mt-1">{errors.phone}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-country"
                    className="block text-xs font-medium text-[#141A18] mb-1.5"
                  >
                    Country
                  </label>
                  <input
                    id="checkout-country"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.countryMax}
                    value={shipping.country}
                    onChange={(e) =>
                      setShipping((s) => ({ ...s, country: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
                    placeholder="Nigeria"
                  />
                  {errors.country && (
                    <p className="text-xs text-[#991B1B] mt-1">
                      {errors.country}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="checkout-street"
                    className="block text-xs font-medium text-[#141A18] mb-1.5"
                  >
                    Street Address
                  </label>
                  <input
                    id="checkout-street"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.streetMax}
                    value={shipping.street}
                    onChange={(e) =>
                      setShipping((s) => ({ ...s, street: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
                    placeholder="14 Admiralty Way, Lekki Phase 1"
                  />
                  {errors.street && (
                    <p className="text-xs text-[#991B1B] mt-1">{errors.street}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-city"
                    className="block text-xs font-medium text-[#141A18] mb-1.5"
                  >
                    City / State
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.cityMax}
                    value={shipping.city}
                    onChange={(e) =>
                      setShipping((s) => ({ ...s, city: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
                    placeholder="Lagos"
                  />
                  {errors.city && (
                    <p className="text-xs text-[#991B1B] mt-1">{errors.city}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-postal"
                    className="block text-xs font-medium text-[#141A18] mb-1.5"
                  >
                    Postal Code
                  </label>
                  <input
                    id="checkout-postal"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.postalCodeMax}
                    value={shipping.postalCode}
                    onChange={(e) =>
                      setShipping((s) => ({ ...s, postalCode: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
                    placeholder="106104"
                  />
                  {errors.postalCode && (
                    <p className="text-xs text-[#991B1B] mt-1">
                      {errors.postalCode}
                    </p>
                  )}
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs text-[#55615C] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="w-4 h-4 accent-[#14533C]"
                />
                <span>Save this delivery address to my account profile for future orders</span>
              </label>
            </div>

            {/* Payment Method */}
            <div className="bg-white border border-[#E2E6E3] p-6 space-y-5">
              <h2 className="font-display text-xl font-semibold text-[#141A18]">
                3. Payment Method
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-4 border text-left transition-colors flex items-start gap-3 ${
                    paymentMethod === 'card'
                      ? 'border-[#14533C] bg-[#14533C]/5'
                      : 'border-[#E2E6E3] bg-[#F8F9F8] hover:border-[#9CA8A2]'
                  }`}
                >
                  <CreditCard
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      paymentMethod === 'card'
                        ? 'text-[#14533C]'
                        : 'text-[#55615C]'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#141A18]">
                      Credit or Debit Card
                    </p>
                    <p className="text-xs text-[#55615C] mt-0.5">
                      Instant order confirmation
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-4 border text-left transition-colors flex items-start gap-3 ${
                    paymentMethod === 'cod'
                      ? 'border-[#14533C] bg-[#14533C]/5'
                      : 'border-[#E2E6E3] bg-[#F8F9F8] hover:border-[#9CA8A2]'
                  }`}
                >
                  <Truck
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      paymentMethod === 'cod'
                        ? 'text-[#14533C]'
                        : 'text-[#55615C]'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#141A18]">
                      Cash on Delivery
                    </p>
                    <p className="text-xs text-[#55615C] mt-0.5">
                      Pay upon parcel arrival
                    </p>
                  </div>
                </button>
              </div>

              {paymentMethod === 'card' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="checkout-card"
                      className="block text-xs font-medium text-[#141A18] mb-1.5"
                    >
                      Card Number
                    </label>
                    <input
                      id="checkout-card"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      value={cardNumber}
                      onChange={(e) =>
                        setCardNumber(formatCardNumberInput(e.target.value))
                      }
                      className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] font-mono text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
                      placeholder="4242 4242 4242 4242"
                    />
                    {errors.cardNumber && (
                      <p className="text-xs text-[#991B1B] mt-1">
                        {errors.cardNumber}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-expiry"
                      className="block text-xs font-medium text-[#141A18] mb-1.5"
                    >
                      Expiration (MM/YY)
                    </label>
                    <input
                      id="checkout-expiry"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      value={cardExpiry}
                      onChange={(e) =>
                        setCardExpiry(formatExpiryInput(e.target.value))
                      }
                      className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] font-mono text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
                      placeholder="09/29"
                    />
                    {errors.expiry && (
                      <p className="text-xs text-[#991B1B] mt-1">
                        {errors.expiry}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-cvc"
                      className="block text-xs font-medium text-[#141A18] mb-1.5"
                    >
                      Security Code (CVC)
                    </label>
                    <input
                      id="checkout-cvc"
                      type="password"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      maxLength={4}
                      value={cardCvc}
                      onChange={(e) =>
                        setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))
                      }
                      className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] font-mono text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
                      placeholder="•••"
                    />
                    {errors.cvc && (
                      <p className="text-xs text-[#991B1B] mt-1">{errors.cvc}</p>
                    )}
                  </div>

                  <p className="sm:col-span-2 text-xs text-[#55615C] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#14533C] shrink-0" aria-hidden="true" />
                    <span>
                      Only the final 4 digits are recorded on your order receipt; full card numbers and security codes are never stored.
                    </span>
                  </p>
                </div>
              ) : (
                <div className="p-4 bg-[#F1F3F1] border border-[#E2E6E3] text-sm text-[#55615C] space-y-1.5">
                  <p className="font-medium text-[#141A18]">
                    Cash on Delivery Terms
                  </p>
                  <p className="text-xs leading-relaxed">
                    Amount payable upon delivery:{' '}
                    <span className="font-mono font-medium text-[#141A18] tabular-nums">
                      {formatCurrency(totalCents)}
                    </span>
                    . Insured delivery is complimentary on orders of ₦100,000 or more. Please ensure your phone number and address above are accurate for courier verification.
                  </p>
                </div>
              )}
            </div>

            {submitError && (
              <div
                role="alert"
                className="p-4 bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
              >
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !user}
              className="w-full h-12 px-6 bg-[#14533C] text-white text-sm font-medium hover:bg-[#0E3D2C] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              {submitting
                ? 'Confirming Order...'
                : !user
                  ? 'Sign in above to Complete Order'
                  : `Place Order — ${formatCurrency(totalCents)}`}
            </button>
          </form>
        </div>

        {/* Right: Sticky Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E2E6E3] p-6">
          <h2 className="font-display text-2xl font-semibold text-[#141A18] pb-4 border-b border-[#E2E6E3]">
            Order Summary
          </h2>

          <ul className="divide-y divide-[#E2E6E3]/80 max-h-96 overflow-y-auto my-2">
            {items.map((item) => (
              <li
                key={`${item.product.id}-${item.variant}`}
                className="py-4 flex items-center gap-4"
              >
                <div className="w-16 h-16 shrink-0 border border-[#E2E6E3] bg-[#ECEFEA] overflow-hidden">
                  <ProductMedia product={item.product} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#141A18] truncate">
                    {item.product.title}
                  </p>
                  <p className="text-xs text-[#55615C] mt-0.5">
                    {item.variant} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-mono text-sm tabular-nums text-[#141A18] shrink-0">
                  {formatCurrency(item.product.priceCents * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-[#E2E6E3] space-y-2.5 text-sm">
            <div className="flex justify-between text-[#55615C]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums text-[#141A18]">
                {formatCurrency(subtotalCents)}
              </span>
            </div>
            <div className="flex justify-between text-[#55615C]">
              <span>Insured Shipping</span>
              <span className="font-mono tabular-nums text-[#141A18]">
                {shippingCents === 0
                  ? 'Complimentary'
                  : formatCurrency(shippingCents)}
              </span>
            </div>
            <div className="flex justify-between text-[#55615C]">
              <span>Estimated VAT (7.5%)</span>
              <span className="font-mono tabular-nums text-[#141A18]">
                {formatCurrency(taxCents)}
              </span>
            </div>
            <div className="pt-3 border-t border-[#E2E6E3] flex justify-between font-semibold text-[#141A18]">
              <span>Total</span>
              <span className="font-mono text-base tabular-nums">
                {formatCurrency(totalCents)}
              </span>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E2E6E3] text-xs text-[#55615C] space-y-1">
            <p className="font-medium text-[#141A18]">Need assistance?</p>
            <p>
              Call or WhatsApp{' '}
              <a
                href={STORE_CONTACTS[0].href}
                className="font-mono text-[#14533C] hover:underline"
              >
                {STORE_CONTACTS[0].display}
              </a>{' '}
              or{' '}
              <a
                href={STORE_CONTACTS[1].href}
                className="font-mono text-[#14533C] hover:underline"
              >
                {STORE_CONTACTS[1].display}
              </a>
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
