import { useState } from 'react';
import { ArrowLeft, Check, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import { ProductMedia } from './ProductMedia';
import { formatCurrency } from '../lib/validation';
import type { Product } from '../types/store';

interface ProductDetailViewProps {
  product: Product;
  onBack: () => void;
  onAddToCart: (product: Product, variant: string, quantity: number) => void;
  relatedProducts: Product[];
  onSelectProduct: (product: Product) => void;
}

export function ProductDetailView({
  product,
  onBack,
  onAddToCart,
  relatedProducts,
  onSelectProduct,
}: ProductDetailViewProps) {
  const [selectedVariant, setSelectedVariant] = useState(product.defaultVariant);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const handleAdd = () => {
    onAddToCart(product, selectedVariant, quantity);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1400);
  };

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 md:py-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#55615C] hover:text-[#141A18] transition-colors mb-8 whitespace-nowrap"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Collection</span>
      </button>

      {/* Contiguous Purchase Module: Sticky Gallery Left + Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          <div className="aspect-[4/3] w-full border border-[#E2E6E3] bg-[#ECEFEA] overflow-hidden">
            <ProductMedia product={product} />
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col">
          <div className="flex items-center gap-2 text-xs text-[#55615C] mb-3">
            <span>{product.categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{product.origin}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#14533C] font-medium">{product.availability}</span>
          </div>

          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#141A18] leading-tight text-balance mb-3">
            {product.title}
          </h1>

          <p className="font-mono text-xl font-medium text-[#141A18] tabular-nums mb-5">
            {formatCurrency(product.priceCents)}
          </p>

          <p className="text-[15px] text-[#55615C] leading-relaxed mb-8">
            {product.description}
          </p>

          {/* Variant Selector */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-medium text-[#141A18]">
                Select Edition / Size
              </span>
              <span className="text-xs text-[#55615C]">{selectedVariant}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {product.variants.map((variant) => {
                const isSelected = selectedVariant === variant;
                return (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => setSelectedVariant(variant)}
                    className={`px-3.5 py-2.5 text-left text-xs font-medium border transition-colors whitespace-nowrap truncate min-h-[42px] ${
                      isSelected
                        ? 'border-[#14533C] bg-[#14533C]/5 text-[#14533C]'
                        : 'border-[#E2E6E3] bg-white text-[#141A18] hover:border-[#9CA8A2]'
                    }`}
                  >
                    {variant}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Primary Buy CTA */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pb-8 border-b border-[#E2E6E3]">
            <div className="inline-flex items-center justify-between border border-[#E2E6E3] bg-white h-12 px-1 shrink-0">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-10 flex items-center justify-center text-[#55615C] hover:text-[#141A18] transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-mono text-sm tabular-nums text-[#141A18]">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                className="w-10 h-10 flex items-center justify-center text-[#55615C] hover:text-[#141A18] transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 h-12 px-6 bg-[#14533C] text-white text-sm font-medium hover:bg-[#0E3D2C] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              {addedFeedback ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Added to Bag</span>
                </>
              ) : (
                <span>
                  Add to Bag — {formatCurrency(product.priceCents * quantity)}
                </span>
              )}
            </button>
          </div>

          {/* Specifications Table */}
          <div className="py-7 border-b border-[#E2E6E3]">
            <h2 className="font-display text-xl font-semibold text-[#141A18] mb-4">
              Specifications
            </h2>
            <dl className="divide-y divide-[#E2E6E3]/80">
              {product.specs.map((spec) => (
                <div
                  key={spec.label}
                  className="py-2.5 flex items-baseline justify-between gap-4 text-sm"
                >
                  <dt className="text-[#55615C] shrink-0">{spec.label}</dt>
                  <dd className="text-[#141A18] text-right font-medium">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Trust & Fulfillment Details */}
          <div className="pt-6 space-y-3 text-xs text-[#55615C]">
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#14533C] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Complimentary insured delivery on orders over ₦100,000. Dispatched within 24 hours in archival protective packaging.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#14533C] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Verified scholarly printings and ethically sourced atelier materials, backed by 30-day returns.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Goods */}
      {relatedProducts.length > 0 && (
        <div className="mt-20 pt-12 border-t border-[#E2E6E3]">
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#141A18] mb-8">
            Companion Pieces
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {relatedProducts.map((rel) => (
              <article
                key={rel.id}
                className="group cursor-pointer flex flex-col bg-white border border-[#E2E6E3] hover:-translate-y-0.5 transition-transform duration-200"
                onClick={() => onSelectProduct(rel)}
              >
                <div className="aspect-[4/3] w-full bg-[#ECEFEA] overflow-hidden">
                  <ProductMedia product={rel} />
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 text-xs text-[#55615C] mb-1.5">
                    <span>{rel.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rel.origin}</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#141A18] group-hover:text-[#14533C] transition-colors mb-2">
                    {rel.title}
                  </h3>
                  <p className="mt-auto font-mono text-sm font-medium text-[#141A18] tabular-nums">
                    {formatCurrency(rel.priceCents)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
