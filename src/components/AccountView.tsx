import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  LogOut,
  Package,
  Truck,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  cancelUserOrder,
  fetchOrderLineItems,
  fetchUserOrders,
  upsertUserProfile,
} from '../lib/storeService';
import {
  BLUEPRINT_LIMITS,
  formatCurrency,
  validateShippingForm,
  type ValidationErrors,
} from '../lib/validation';
import type {
  OrderLineItemRecord,
  OrderRecord,
  OrderStatus,
  ShippingDetails,
} from '../types/store';

interface AccountViewProps {
  user: User | null;
  authReady: boolean;
  savedProfile: ShippingDetails | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onProfileSaved: (profile: ShippingDetails) => void;
  onBrowseStore: () => void;
}

function StatusDisplay({ status }: { status: OrderStatus }) {
  switch (status) {
    case 'confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14533C]">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Confirmed — Preparing Shipment</span>
        </span>
      );
    case 'preparing':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14533C]">
          <Package className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Packing at Atelier</span>
        </span>
      );
    case 'shipped':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14533C]">
          <Truck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>In Transit</span>
        </span>
      );
    case 'delivered':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#141A18]">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Delivered</span>
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#991B1B]">
          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Cancelled</span>
        </span>
      );
  }
}

export function AccountView({
  user,
  authReady,
  savedProfile,
  onSignIn,
  onSignOut,
  onProfileSaved,
  onBrowseStore,
}: AccountViewProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'address'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [itemsByOrder, setItemsByOrder] = useState<
    Record<string, OrderLineItemRecord[]>
  >({});
  const [loadingItemsId, setLoadingItemsId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  // Saved Shipping Profile State
  const [profileForm, setProfileForm] = useState<ShippingDetails>({
    displayName: savedProfile?.displayName || user?.displayName || '',
    email: savedProfile?.email || user?.email || '',
    phone: savedProfile?.phone || '',
    street: savedProfile?.street || '',
    city: savedProfile?.city || '',
    postalCode: savedProfile?.postalCode || '',
    country: savedProfile?.country || 'United States',
  });
  const [profileErrors, setProfileErrors] = useState<ValidationErrors>({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedNotice, setProfileSavedNotice] = useState(false);

  useEffect(() => {
    setProfileForm({
      displayName: savedProfile?.displayName || user?.displayName || '',
      email: savedProfile?.email || user?.email || '',
      phone: savedProfile?.phone || '',
      street: savedProfile?.street || '',
      city: savedProfile?.city || '',
      postalCode: savedProfile?.postalCode || '',
      country: savedProfile?.country || 'United States',
    });
  }, [savedProfile, user]);

  useEffect(() => {
    if (!authReady || !user) {
      setOrders([]);
      return;
    }

    let cancelled = false;
    setLoadingOrders(true);
    setOrdersError('');

    fetchUserOrders(user.uid)
      .then((list) => {
        if (!cancelled) {
          setOrders(list);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOrdersError(
            'Unable to load your order history right now. Please try again.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingOrders(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const handleToggleReceipt = async (orderId: string) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
      return;
    }
    setExpandedOrderId(orderId);
    if (!user || itemsByOrder[orderId]) return;

    setLoadingItemsId(orderId);
    try {
      const lineItems = await fetchOrderLineItems(orderId, user.uid);
      setItemsByOrder((prev) => ({ ...prev, [orderId]: lineItems }));
    } catch {
      setOrdersError('Could not load itemized receipt for this order.');
    } finally {
      setLoadingItemsId(null);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    setCancellingId(orderId);
    setOrdersError('');
    try {
      await cancelUserOrder(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o))
      );
      setConfirmCancelId(null);
    } catch {
      setOrdersError('Unable to cancel this order right now.');
    } finally {
      setCancellingId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileSavedNotice(false);

    const validation = validateShippingForm(profileForm);
    if (Object.keys(validation).length > 0) {
      setProfileErrors(validation);
      return;
    }

    setProfileErrors({});
    setSavingProfile(true);
    try {
      await upsertUserProfile(user.uid, profileForm);
      onProfileSaved(profileForm);
      setProfileSavedNotice(true);
      window.setTimeout(() => setProfileSavedNotice(false), 3000);
    } catch {
      setOrdersError('Unable to save your shipping profile right now.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSignInClick = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      await onSignIn();
    } catch {
      setAuthError('Sign-in was cancelled or blocked. Please try again.');
    } finally {
      setSigningIn(false);
    }
  };

  if (!authReady) {
    return (
      <section className="max-w-5xl mx-auto px-6 py-16">
        <div className="bg-white border border-[#E2E6E3] p-10 text-center text-sm text-[#55615C]">
          Loading account session...
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-16 md:py-24">
        <div className="bg-white border border-[#E2E6E3] p-8 md:p-12">
          <p className="text-xs text-[#14533C] font-medium mb-2">
            Customer Accounts
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#141A18] text-balance mb-4">
            Sign in to view your order history and saved addresses
          </h1>
          <p className="text-[15px] text-[#55615C] leading-relaxed mb-8 max-w-xl">
            Every Dar Al-Noor order is archived privately under your verified Google account so you can review itemized receipts, check fulfillment status, and check out faster.
          </p>

          {authError && (
            <div
              role="alert"
              className="mb-6 p-3.5 bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
            >
              {authError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={signingIn}
              onClick={handleSignInClick}
              className="px-6 py-3 bg-[#14533C] text-white text-sm font-medium hover:bg-[#0E3D2C] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {signingIn ? 'Signing in...' : 'Sign in with Google'}
            </button>
            <button
              type="button"
              onClick={onBrowseStore}
              className="px-5 py-3 border border-[#E2E6E3] bg-white text-[#141A18] text-sm font-medium hover:border-[#9CA8A2] transition-colors whitespace-nowrap"
            >
              Browse Collection
            </button>
          </div>
        </div>
      </section>
    );
  }

  const totalSpentCents = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.totalCents, 0);

  return (
    <section className="max-w-5xl mx-auto px-6 py-10 md:py-14">
      {/* Account Header */}
      <div className="pb-8 border-b border-[#E2E6E3] flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <p className="text-xs text-[#55615C] mb-1.5">Customer Account</p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#141A18]">
            {user.displayName || 'Dar Al-Noor Member'}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#55615C] mt-2">
            <span>{user.email}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{orders.length} Orders</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#141A18]">
              {formatCurrency(totalSpentCents)} Lifetime Total
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#E2E6E3] bg-white text-xs font-medium text-[#55615C] hover:text-[#141A18] hover:border-[#9CA8A2] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Interactive Section Switcher */}
      <div className="mt-8 mb-8 inline-flex items-center gap-1 p-1 bg-[#ECEFEA] border border-[#E2E6E3]">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            activeTab === 'orders'
              ? 'bg-white text-[#141A18] shadow-xs'
              : 'text-[#55615C] hover:text-[#141A18]'
          }`}
        >
          Order History ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('address')}
          className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            activeTab === 'address'
              ? 'bg-white text-[#141A18] shadow-xs'
              : 'text-[#55615C] hover:text-[#141A18]'
          }`}
        >
          Saved Shipping Address
        </button>
      </div>

      {ordersError && (
        <div
          role="alert"
          className="mb-6 p-4 bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
        >
          {ordersError}
        </div>
      )}

      {/* Tab 1: Order History */}
      {activeTab === 'orders' && (
        <div>
          {loadingOrders ? (
            <div className="bg-white border border-[#E2E6E3] p-10 text-center text-sm text-[#55615C]">
              Loading your orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white border border-[#E2E6E3] p-10 text-center">
              <h2 className="font-display text-2xl font-semibold text-[#141A18] mb-2">
                No orders yet
              </h2>
              <p className="text-sm text-[#55615C] mb-6 max-w-md mx-auto">
                Once you complete checkout, your confirmed orders, delivery addresses, and itemized receipts will appear here.
              </p>
              <button
                type="button"
                onClick={onBrowseStore}
                className="px-5 py-2.5 bg-[#14533C] text-white text-sm font-medium hover:bg-[#0E3D2C] transition-colors whitespace-nowrap"
              >
                Explore Storefront
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const isExpanded = expandedOrderId === order.id;
                const lineItems = itemsByOrder[order.id] || [];
                const orderDate = new Date(order.createdAtMs).toLocaleDateString(
                  'en-US',
                  {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  }
                );

                return (
                  <article
                    key={order.id}
                    className="bg-white border border-[#E2E6E3]"
                  >
                    <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#55615C]">
                          <span className="font-mono font-medium text-[#141A18] tabular-nums">
                            {order.orderNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{orderDate}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {order.itemCount}{' '}
                            {order.itemCount === 1 ? 'item' : 'items'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {order.paymentMethod === 'card'
                              ? `Card •••• ${order.cardLast4}`
                              : 'Cash on Delivery'}
                          </span>
                        </div>

                        <StatusDisplay status={order.status} />
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-6">
                        <span className="font-mono text-base font-medium text-[#141A18] tabular-nums">
                          {formatCurrency(order.totalCents)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleReceipt(order.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E2E6E3] text-xs font-medium text-[#141A18] hover:border-[#9CA8A2] transition-colors whitespace-nowrap"
                        >
                          <span>
                            {isExpanded ? 'Hide Receipt' : 'View Receipt'}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-6 pb-6 pt-5 border-t border-[#E2E6E3] bg-[#F8F9F8] space-y-5">
                        <div>
                          <h3 className="font-sans text-xs font-semibold text-[#141A18] mb-3">
                            Itemized Receipt
                          </h3>
                          {loadingItemsId === order.id ? (
                            <p className="text-xs text-[#55615C]">
                              Loading line items...
                            </p>
                          ) : (
                            <div className="bg-white border border-[#E2E6E3] divide-y divide-[#E2E6E3]/80">
                              {lineItems.map((item) => (
                                <div
                                  key={item.id}
                                  className="px-4 py-3 flex items-baseline justify-between gap-4 text-sm"
                                >
                                  <div>
                                    <p className="font-medium text-[#141A18]">
                                      {item.title}
                                    </p>
                                    <p className="text-xs text-[#55615C] mt-0.5">
                                      {item.variant} ·{' '}
                                      <span className="font-mono tabular-nums">
                                        {formatCurrency(item.unitPriceCents)} ×{' '}
                                        {item.quantity}
                                      </span>
                                    </p>
                                  </div>
                                  <span className="font-mono text-sm tabular-nums text-[#141A18] shrink-0">
                                    {formatCurrency(item.lineTotalCents)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                          <div>
                            <p className="font-semibold text-[#141A18] mb-1.5">
                              Shipping Destination
                            </p>
                            <p className="text-[#55615C] leading-relaxed">
                              {order.shippingName}
                              <br />
                              {order.shippingStreet}
                              <br />
                              {order.shippingCity}, {order.shippingPostalCode}
                              <br />
                              {order.shippingCountry} · {order.shippingPhone}
                            </p>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[#55615C]">
                              <span>Subtotal</span>
                              <span className="font-mono tabular-nums text-[#141A18]">
                                {formatCurrency(order.subtotalCents)}
                              </span>
                            </div>
                            <div className="flex justify-between text-[#55615C]">
                              <span>Shipping</span>
                              <span className="font-mono tabular-nums text-[#141A18]">
                                {order.shippingCents === 0
                                  ? 'Complimentary'
                                  : formatCurrency(order.shippingCents)}
                              </span>
                            </div>
                            <div className="flex justify-between text-[#55615C]">
                              <span>Tax</span>
                              <span className="font-mono tabular-nums text-[#141A18]">
                                {formatCurrency(order.taxCents)}
                              </span>
                            </div>
                            <div className="pt-2 border-t border-[#E2E6E3] flex justify-between font-semibold text-[#141A18] text-sm">
                              <span>Total</span>
                              <span className="font-mono tabular-nums">
                                {formatCurrency(order.totalCents)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {order.status === 'confirmed' && (
                          <div className="pt-3 border-t border-[#E2E6E3] flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs text-[#55615C]">
                              Need to make changes? You can cancel before the parcel leaves our atelier.
                            </p>
                            {confirmCancelId === order.id ? (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={cancellingId === order.id}
                                  onClick={() => handleCancelOrder(order.id)}
                                  className="px-3.5 py-1.5 bg-[#991B1B] text-white text-xs font-medium hover:bg-[#7F1D1D] disabled:opacity-60 transition-colors whitespace-nowrap"
                                >
                                  {cancellingId === order.id
                                    ? 'Cancelling...'
                                    : 'Confirm Cancellation'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(null)}
                                  className="px-3.5 py-1.5 border border-[#E2E6E3] bg-white text-xs font-medium text-[#141A18] whitespace-nowrap"
                                >
                                  Keep Order
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(order.id)}
                                className="text-xs font-medium text-[#991B1B] hover:underline whitespace-nowrap"
                              >
                                Cancel Order
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Saved Shipping Address */}
      {activeTab === 'address' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-[#E2E6E3] p-6 md:p-8 max-w-2xl space-y-5"
          noValidate
        >
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#141A18]">
              Default Shipping Address
            </h2>
            <p className="text-xs text-[#55615C] mt-1">
              Stored privately in your account to pre-fill future checkouts.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-medium text-[#141A18] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={BLUEPRINT_LIMITS.displayNameMax}
                value={profileForm.displayName}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, displayName: e.target.value }))
                }
                className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
              />
              {profileErrors.displayName && (
                <p className="text-xs text-[#991B1B] mt-1">
                  {profileErrors.displayName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="block text-xs font-medium text-[#141A18] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                maxLength={BLUEPRINT_LIMITS.emailMax}
                value={profileForm.email}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, email: e.target.value }))
                }
                className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
              />
              {profileErrors.email && (
                <p className="text-xs text-[#991B1B] mt-1">
                  {profileErrors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="block text-xs font-medium text-[#141A18] mb-1.5"
              >
                Phone Number
              </label>
              <input
                id="profile-phone"
                type="tel"
                maxLength={BLUEPRINT_LIMITS.phoneMax}
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, phone: e.target.value }))
                }
                className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
              />
              {profileErrors.phone && (
                <p className="text-xs text-[#991B1B] mt-1">
                  {profileErrors.phone}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-country"
                className="block text-xs font-medium text-[#141A18] mb-1.5"
              >
                Country
              </label>
              <input
                id="profile-country"
                type="text"
                maxLength={BLUEPRINT_LIMITS.countryMax}
                value={profileForm.country}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, country: e.target.value }))
                }
                className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
              />
              {profileErrors.country && (
                <p className="text-xs text-[#991B1B] mt-1">
                  {profileErrors.country}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="profile-street"
                className="block text-xs font-medium text-[#141A18] mb-1.5"
              >
                Street Address
              </label>
              <input
                id="profile-street"
                type="text"
                maxLength={BLUEPRINT_LIMITS.streetMax}
                value={profileForm.street}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, street: e.target.value }))
                }
                className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
              />
              {profileErrors.street && (
                <p className="text-xs text-[#991B1B] mt-1">
                  {profileErrors.street}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-city"
                className="block text-xs font-medium text-[#141A18] mb-1.5"
              >
                City
              </label>
              <input
                id="profile-city"
                type="text"
                maxLength={BLUEPRINT_LIMITS.cityMax}
                value={profileForm.city}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, city: e.target.value }))
                }
                className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
              />
              {profileErrors.city && (
                <p className="text-xs text-[#991B1B] mt-1">
                  {profileErrors.city}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-postal"
                className="block text-xs font-medium text-[#141A18] mb-1.5"
              >
                Postal / ZIP Code
              </label>
              <input
                id="profile-postal"
                type="text"
                maxLength={BLUEPRINT_LIMITS.postalCodeMax}
                value={profileForm.postalCode}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, postalCode: e.target.value }))
                }
                className="w-full h-11 px-3.5 bg-[#F8F9F8] border border-[#E2E6E3] text-sm text-[#141A18] focus:outline-none focus:border-[#14533C]"
              />
              {profileErrors.postalCode && (
                <p className="text-xs text-[#991B1B] mt-1">
                  {profileErrors.postalCode}
                </p>
              )}
            </div>
          </div>

          <div className="pt-2 flex items-center gap-4">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 bg-[#14533C] text-white text-sm font-medium hover:bg-[#0E3D2C] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {savingProfile ? 'Saving...' : 'Save Address'}
            </button>
            {profileSavedNotice && (
              <span className="text-xs font-medium text-[#14533C]">
                Shipping address updated.
              </span>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
