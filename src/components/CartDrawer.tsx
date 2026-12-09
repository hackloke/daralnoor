import { ArrowRight, Minus, Plus, Trash2, X } from 'lucide-react';
import { ProductMedia } from './ProductMedia';
import {
  calculateShippingCents,
  calculateTaxCents,
  formatCurrency,
  FREE_SHIPPING_THRESHOLD_KOBO,
} from '../lib/validation';
import type { CartItem } from '../types/store';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (productId: string, variant: string, delta: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotalCents = items.reduce(
    (sum, item) => sum + item.product.priceCents * item.quantity,
    0
  );
  const shippingCents = calculateShippingCents(subtotalCents);
  const taxCents = calculateTaxCents(subtotalCents);
  const totalCents = subtotalCents + shippingCents + taxCents;
  const freeShippingRemaining = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_KOBO - subtotalCents
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#141A18]/40 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 w-full max-w-md bg-[#F8F9F8] h-full flex flex-col border-l border-[#E2E6E3]">
        <div className="px-6 py-5 bg-white border-b border-[#E2E6E3] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#141A18]">
              Shopping Bag
            </h2>
            <p className="text-xs text-[#55615C] mt-0.5 tabular-nums">
              {items.reduce((sum, item) => sum + item.quantity, 0)} items selected
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="w-10 h-10 flex items-center justify-center text-[#55615C] hover:text-[#141A18] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Notice */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#F1F3F1] border-b border-[#E2E6E3] text-xs text-[#55615C]">
            {freeShippingRemaining === 0 ? (
              <span className="text-[#14533C] font-medium">
                Complimentary insured shipping unlocked for this order.
              </span>
            ) : (
              <span>
                Add{' '}
                <span className="font-mono font-medium text-[#141A18] tabular-nums">
                  {formatCurrency(freeShippingRemaining)}
                </span>{' '}
                more for complimentary insured shipping.
              </span>
            )}
          </div>
        )}

        {/* Itemized List */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <p className="font-display text-2xl font-medium text-[#141A18] mb-2">
                Your bag is currently empty
              </p>
              <p className="text-sm text-[#55615C] max-w-xs mb-6">
                Explore clothbound editions, woven prayer mats, and tailored modest attire.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-[#14533C] text-white text-sm font-medium hover:bg-[#0E3D2C] transition-colors whitespace-nowrap"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E6E3]">
              {items.map((item) => (
                <li
                  key={`${item.product.id}-${item.variant}`}
                  className="py-5 first:pt-0 flex gap-4"
                >
                  <div className="w-20 h-20 shrink-0 border border-[#E2E6E3] bg-[#ECEFEA] overflow-hidden">
                    <ProductMedia product={item.product} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#141A18] leading-snug">
                        {item.product.title}
                      </h3>
                      <button
                        type="button"
                        aria-label={`Remove ${item.product.title}`}
                        onClick={() =>
                          onRemoveItem(item.product.id, item.variant)
                        }
                        className="text-[#55615C] hover:text-[#991B1B] transition-colors p-1 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#55615C] mt-0.5 truncate">
                      {item.variant}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="inline-flex items-center border border-[#E2E6E3] bg-white">
                        <button
                          type="button"
                          aria-label="Decrease item quantity"
                          onClick={() =>
                            onUpdateQuantity(item.product.id, item.variant, -1)
                          }
                          className="w-8 h-8 flex items-center justify-center text-[#55615C] hover:text-[#141A18]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono text-xs tabular-nums text-[#141A18]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase item quantity"
                          onClick={() =>
                            onUpdateQuantity(item.product.id, item.variant, 1)
                          }
                          className="w-8 h-8 flex items-center justify-center text-[#55615C] hover:text-[#141A18]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-medium text-[#141A18] tabular-nums">
                        {formatCurrency(item.product.priceCents * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Summary & Checkout Footer */}
        {items.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E2E6E3] space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-[#55615C]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#141A18]">
                  {formatCurrency(subtotalCents)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#55615C]">
                <span>Insured Shipping</span>
                <span className="font-mono tabular-nums text-[#141A18]">
                  {shippingCents === 0 ? 'Complimentary' : formatCurrency(shippingCents)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#55615C]">
                <span>Estimated VAT (7.5%)</span>
                <span className="font-mono tabular-nums text-[#141A18]">
                  {formatCurrency(taxCents)}
                </span>
              </div>
              <div className="pt-2.5 border-t border-[#E2E6E3] flex items-center justify-between font-semibold text-[#141A18]">
                <span>Estimated Total</span>
                <span className="font-mono text-base tabular-nums">
                  {formatCurrency(totalCents)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full h-12 px-5 bg-[#14533C] text-white text-sm font-medium hover:bg-[#0E3D2C] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
