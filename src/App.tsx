import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowRight, Check, Phone, Plus, Search } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, type ActiveView } from './components/Navbar';
import { ProductMedia } from './components/ProductMedia';
import { ProductDetailView } from './components/ProductDetailView';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { AccountView } from './components/AccountView';
import {
  CATEGORY_OPTIONS,
  HERO_IMAGE,
  PRODUCTS,
  STORE_CONTACTS,
} from './data/products';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import { fetchUserProfile } from './lib/storeService';
import { formatCurrency } from './lib/validation';
import type {
  CartItem,
  Product,
  ProductCategory,
  ShippingDetails,
} from './types/store';

const CART_STORAGE_KEY = 'dar_al_noor_cart_v1';

type SortOrder = 'featured' | 'price-asc' | 'price-desc';

function loadPersistedCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as {
      productId: string;
      variant: string;
      quantity: number;
    }[];
    if (!Array.isArray(parsed)) return [];
    const hydrated: CartItem[] = [];
    for (const entry of parsed) {
      const product = PRODUCTS.find((p) => p.id === entry.productId);
      if (product && entry.quantity > 0) {
        hydrated.push({
          product,
          variant: entry.variant || product.defaultVariant,
          quantity: Math.min(20, Math.max(1, Number(entry.quantity))),
        });
      }
    }
    return hydrated;
  } catch {
    return [];
  }
}

function StorefrontApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [savedProfile, setSavedProfile] = useState<ShippingDetails | null>(null);

  const [activeView, setActiveView] = useState<ActiveView>('storefront');
  const [selectedCategory, setSelectedCategory] = useState<
    'all' | ProductCategory
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('featured');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>(loadPersistedCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [quickAddedId, setQuickAddedId] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const catalogRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setSavedProfile(null);
      return;
    }

    let cancelled = false;
    fetchUserProfile(user.uid)
      .then((profile) => {
        if (!cancelled) {
          setSavedProfile(profile);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSavedProfile(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  useEffect(() => {
    try {
      const serializable = cart.map((item) => ({
        productId: item.product.id,
        variant: item.variant,
        quantity: item.quantity,
      }));
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage quota errors in restricted iframe environments
    }
  }, [cart]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const filteredProducts = useMemo(() => {
    const queryLower = searchQuery.trim().toLowerCase();
    const list = PRODUCTS.filter((product) => {
      const matchesCat =
        selectedCategory === 'all' || product.category === selectedCategory;
      const matchesQuery =
        !queryLower ||
        product.title.toLowerCase().includes(queryLower) ||
        product.subtitle.toLowerCase().includes(queryLower) ||
        product.origin.toLowerCase().includes(queryLower) ||
        product.categoryLabel.toLowerCase().includes(queryLower);
      return matchesCat && matchesQuery;
    });

    if (sortOrder === 'price-asc') {
      return [...list].sort((a, b) => a.priceCents - b.priceCents);
    }
    if (sortOrder === 'price-desc') {
      return [...list].sort((a, b) => b.priceCents - a.priceCents);
    }
    return list;
  }, [selectedCategory, searchQuery, sortOrder]);

  const handleAddToCart = (
    product: Product,
    variant: string,
    quantity = 1,
    openDrawer = true
  ) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.product.id === product.id && item.variant === variant
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: Math.min(20, updated[idx].quantity + quantity),
        };
        return updated;
      }
      return [...prev, { product, variant, quantity }];
    });

    if (openDrawer) {
      setCartOpen(true);
    } else {
      setQuickAddedId(product.id);
      window.setTimeout(() => setQuickAddedId(null), 1200);
    }
  };

  const handleUpdateCartQuantity = (
    productId: string,
    variant: string,
    delta: number
  ) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId && item.variant === variant) {
            const nextQty = item.quantity + delta;
            return nextQty <= 0
              ? null
              : { ...item, quantity: Math.min(20, nextQty) };
          }
          return item;
        })
        .filter((item): item is CartItem => item !== null)
    );
  };

  const handleRemoveCartItem = (productId: string, variant: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.product.id === productId && item.variant === variant)
      )
    );
  };

  const handleSelectCategoryNav = (category: 'all' | ProductCategory) => {
    setSelectedCategory(category);
    setSelectedProduct(null);
    setActiveView('storefront');
    window.setTimeout(() => {
      catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    setActiveView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignIn = async () => {
    await signInWithGoogle();
  };

  const handleSignOut = async () => {
    await signOutUser();
    setSavedProfile(null);
  };

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];
    return PRODUCTS.filter((p) => p.id !== selectedProduct.id).slice(0, 3);
  }, [selectedProduct]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F8] text-[#141A18]">
      <Navbar
        activeView={activeView}
        activeCategory={selectedCategory}
        cartCount={cartCount}
        onSelectCategory={handleSelectCategoryNav}
        onOpenAccount={() => {
          setActiveView('account');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenCart={() => setCartOpen(true)}
        onGoHome={() => {
          setSelectedCategory('all');
          setSelectedProduct(null);
          setActiveView('storefront');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main className="flex-1">
        {activeView === 'storefront' && (
          <>
            {/* Section 1: Editorial Storefront Hero */}
            <section className="border-b border-[#E2E6E3] bg-white">
              <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-center">
                  <p className="text-xs text-[#55615C] mb-4">
                    Scholarly Editions · Woven Prayer Goods · Tailored Attire
                  </p>
                  <h1
                    className="font-display font-semibold text-[#141A18] leading-[1.08] tracking-tight text-balance mb-5"
                    style={{ fontSize: 'clamp(2.35rem, 4vw, 3.65rem)' }}
                  >
                    Timeless Islamic books, materials, and modest attire.
                  </h1>
                  <p className="text-[15px] text-[#55615C] leading-relaxed max-w-md mb-8">
                    Thoughtfully sourced Mushafs, classical scholarship, natural wool prayer rugs, and architectural linen garments crafted for daily devotion and enduring homes.
                  </p>

                  <div className="flex flex-wrap items-center gap-5">
                    <button
                      type="button"
                      onClick={() =>
                        catalogRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        })
                      }
                      className="px-6 py-3 bg-[#14533C] text-white text-sm font-medium hover:bg-[#0E3D2C] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      <span>Explore Collection</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('account');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-sm font-medium text-[#141A18] border-b border-[#141A18]/40 hover:border-[#14533C] hover:text-[#14533C] pb-0.5 transition-colors whitespace-nowrap"
                    >
                      {user ? 'My Order History' : 'Sign In for Orders'}
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[300px] w-full bg-[#ECEFEA] border border-[#E2E6E3] overflow-hidden">
                    {!heroImgFailed ? (
                      <img
                        src={HERO_IMAGE}
                        alt="Dar Al-Noor curated table displaying a clothbound Quran on a walnut stand, a woven sage wool prayer mat, brushed brass censer, and folded linen attire"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-10 text-center bg-[#ECEFEA]">
                        <p className="font-display text-2xl text-[#14533C]">
                          Dar Al-Noor — House of Light &amp; Craft
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Curated Collection Catalog */}
            <section
              ref={catalogRef}
              id="catalog"
              className="max-w-7xl mx-auto px-6 py-14 md:py-20"
            >
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E2E6E3]">
                <div>
                  <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#141A18]">
                    Curated Collection
                  </h2>
                  <p className="text-sm text-[#55615C] mt-1.5">
                    {filteredProducts.length}{' '}
                    {filteredProducts.length === 1 ? 'offering' : 'offerings'} available
                    {selectedCategory !== 'all' ? ` in ${CATEGORY_OPTIONS.find((c) => c.id === selectedCategory)?.label}` : ''}
                  </p>
                </div>

                {/* Interactive Filter Controls, Search, and Sort */}
                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                  <div
                    role="tablist"
                    aria-label="Filter by category"
                    className="inline-flex items-center gap-1 p-1 bg-[#ECEFEA] border border-[#E2E6E3] overflow-x-auto"
                  >
                    {CATEGORY_OPTIONS.map((cat) => {
                      const active = selectedCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          role="tab"
                          aria-selected={active}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-white text-[#141A18] shadow-xs'
                              : 'text-[#55615C] hover:text-[#141A18]'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative">
                    <Search
                      className="w-4 h-4 text-[#55615C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search books, rugs, attire..."
                      aria-label="Search store catalog"
                      className="h-10 pl-9 pr-3 w-full sm:w-56 bg-white border border-[#E2E6E3] text-xs text-[#141A18] placeholder:text-[#78847F] focus:outline-none focus:border-[#14533C]"
                    />
                  </div>

                  <select
                    aria-label="Sort products"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                    className="h-10 px-3 bg-white border border-[#E2E6E3] text-xs font-medium text-[#141A18] focus:outline-none focus:border-[#14533C]"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="py-16 text-center bg-white border border-[#E2E6E3] mt-8">
                  <p className="font-display text-2xl font-medium text-[#141A18] mb-2">
                    No matching pieces found
                  </p>
                  <p className="text-sm text-[#55615C] mb-5">
                    Try adjusting your category filter or search terms.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 bg-[#14533C] text-white text-xs font-medium hover:bg-[#0E3D2C] transition-colors whitespace-nowrap"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredProducts.map((product) => {
                    const isJustAdded = quickAddedId === product.id;
                    return (
                      <article
                        key={product.id}
                        className="group flex flex-col bg-white border border-[#E2E6E3] transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenProduct(product)}
                          className="aspect-[4/3] w-full bg-[#ECEFEA] overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-[#14533C]"
                        >
                          <ProductMedia product={product} />
                        </button>

                        <div className="p-5 flex flex-col flex-1">
                          <div className="flex items-center justify-between gap-2 text-xs text-[#55615C] mb-2">
                            <span className="truncate">
                              {product.categoryLabel} · {product.origin}
                            </span>
                            <span className="text-[#14533C] shrink-0">
                              {product.availability}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenProduct(product)}
                            className="text-left focus-visible:outline-2 focus-visible:outline-[#14533C]"
                          >
                            <h3 className="font-display text-xl font-semibold text-[#141A18] group-hover:text-[#14533C] transition-colors leading-snug">
                              {product.title}
                            </h3>
                          </button>

                          <p className="text-xs text-[#55615C] leading-relaxed mt-2 mb-5 line-clamp-2">
                            {product.subtitle}
                          </p>

                          <div className="mt-auto pt-4 border-t border-[#E2E6E3]/80 flex items-center justify-between gap-3">
                            <span className="font-mono text-[15px] font-medium text-[#141A18] tabular-nums">
                              {formatCurrency(product.priceCents)}
                            </span>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleOpenProduct(product)}
                                className="px-3 py-2 text-xs font-medium text-[#55615C] hover:text-[#141A18] transition-colors whitespace-nowrap"
                              >
                                Details
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleAddToCart(
                                    product,
                                    product.defaultVariant,
                                    1,
                                    false
                                  )
                                }
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#14533C] text-white text-xs font-medium hover:bg-[#0E3D2C] transition-colors whitespace-nowrap"
                              >
                                {isJustAdded ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Added</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Add</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Section 3: Craftsmanship, Standards & Attributed Reviews */}
            <section className="border-t border-[#E2E6E3] bg-white">
              <div className="max-w-7xl mx-auto px-6 py-16 md:py-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                  <div className="lg:col-span-5">
                    <p className="text-xs text-[#14533C] font-medium mb-3">
                      Our Provenance &amp; Standard
                    </p>
                    <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#141A18] leading-tight text-balance mb-4">
                      Built for quiet devotion and generational use.
                    </h2>
                    <p className="text-[15px] text-[#55615C] leading-relaxed mb-6">
                      Every edition, woven prayer rug, and modest garment at Dar Al-Noor is produced in direct partnership with independent binders in Medina, shuttle-loom weavers in Konya, and family tailoring workshops in Istanbul and Dubai.
                    </p>
                    <div className="pt-5 border-t border-[#E2E6E3] space-y-2 text-xs">
                      <p className="font-medium text-[#141A18]">
                        Direct Inquiries &amp; Concierge Orders
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[#55615C]">
                        {STORE_CONTACTS.map((contact) => (
                          <a
                            key={contact.raw}
                            href={contact.href}
                            className="inline-flex items-center gap-1.5 font-mono text-[#14533C] hover:underline whitespace-nowrap"
                          >
                            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{contact.display}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 space-y-8">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-8 border-b border-[#E2E6E3]">
                      <div>
                        <p className="font-mono text-2xl font-medium text-[#141A18] tabular-nums">
                          90gsm+
                        </p>
                        <p className="text-xs text-[#55615C] mt-1 leading-relaxed">
                          Acid-free ivory archival paper sewn to open flat on every hardcover volume.
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-2xl font-medium text-[#141A18] tabular-nums">
                          24 hrs
                        </p>
                        <p className="text-xs text-[#55615C] mt-1 leading-relaxed">
                          Insured nationwide &amp; international dispatch with full order tracking.
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-2xl font-medium text-[#141A18] tabular-nums">
                          ₦100k+
                        </p>
                        <p className="text-xs text-[#55615C] mt-1 leading-relaxed">
                          Complimentary insured delivery and 30-day returns on every qualifying order.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                      <figure>
                        <blockquote className="text-sm text-[#141A18] leading-relaxed mb-3">
                          “We replaced three worn study copies in our community library with Dar Al-Noor’s clothbound Mushafs. The Smyth-sewn binding lies flat without creasing the spine after eight months of daily circles.”
                        </blockquote>
                        <figcaption className="text-xs text-[#55615C]">
                          <span className="font-medium text-[#141A18]">
                            Dr. Tariq Al-Khatib
                          </span>{' '}
                          · Program Director, Crescent Study Circle
                        </figcaption>
                      </figure>

                      <figure>
                        <blockquote className="text-sm text-[#141A18] leading-relaxed mb-3">
                          “The Anatolian wool prayer mat and Belgian linen thobe arrived in archival wraps within two days. Having itemized receipts and past sizes saved in my account makes gifting effortless.”
                        </blockquote>
                        <figcaption className="text-xs text-[#55615C]">
                          <span className="font-medium text-[#141A18]">
                            Nadia Benali
                          </span>{' '}
                          · Architect, London
                        </figcaption>
                      </figure>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activeView === 'product' && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            onBack={() => {
              setActiveView('storefront');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAddToCart={(product, variant, qty) =>
              handleAddToCart(product, variant, qty, true)
            }
            relatedProducts={relatedProducts}
            onSelectProduct={handleOpenProduct}
          />
        )}

        {activeView === 'checkout' && (
          <CheckoutView
            user={user}
            authReady={authReady}
            savedProfile={savedProfile}
            items={cart}
            onSignIn={handleSignIn}
            onBackToStore={() => {
              setActiveView('storefront');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOrderComplete={(_order, _lineItems, updatedProfile) => {
              setCart([]);
              if (updatedProfile) {
                setSavedProfile(updatedProfile);
              }
            }}
            onViewOrderHistory={() => {
              setActiveView('account');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'account' && (
          <AccountView
            user={user}
            authReady={authReady}
            savedProfile={savedProfile}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onProfileSaved={(profile) => setSavedProfile(profile)}
            onBrowseStore={() => {
              setActiveView('storefront');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      {/* Section 4: Minimal Architectural Footer */}
      <footer className="border-t border-[#E2E6E3] bg-[#F1F3F1]">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <p className="font-display text-2xl font-semibold text-[#141A18] mb-2">
              Dar Al-Noor
            </p>
            <p className="text-xs text-[#55615C] max-w-sm leading-relaxed">
              Modern boutique dedicated to scholarly Islamic books, woven devotional materials, and tailored modest attire.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2 text-xs">
            <p className="font-semibold text-[#141A18] mb-2">Departments</p>
            <button
              type="button"
              onClick={() => handleSelectCategoryNav('books')}
              className="block text-[#55615C] hover:text-[#141A18] transition-colors"
            >
              Islamic Books &amp; Mushafs
            </button>
            <button
              type="button"
              onClick={() => handleSelectCategoryNav('materials')}
              className="block text-[#55615C] hover:text-[#141A18] transition-colors"
            >
              Prayer Mats &amp; Materials
            </button>
            <button
              type="button"
              onClick={() => handleSelectCategoryNav('clothing')}
              className="block text-[#55615C] hover:text-[#141A18] transition-colors"
            >
              Modest Clothing
            </button>
          </div>

          <div className="md:col-span-4 space-y-2 text-xs">
            <p className="font-semibold text-[#141A18] mb-2">Customer Care &amp; Contact</p>
            <button
              type="button"
              onClick={() => {
                setActiveView('account');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="block text-[#55615C] hover:text-[#141A18] transition-colors"
            >
              Account &amp; Order History
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="block text-[#55615C] hover:text-[#141A18] transition-colors"
            >
              Shopping Bag ({cartCount})
            </button>
            <div className="pt-2 space-y-1.5">
              {STORE_CONTACTS.map((contact) => (
                <a
                  key={contact.raw}
                  href={contact.href}
                  className="flex items-center gap-1.5 font-mono text-[#141A18] hover:text-[#14533C] transition-colors whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 text-[#14533C]" aria-hidden="true" />
                  <span>{contact.display}</span>
                </a>
              ))}
            </div>
            <p className="text-[#55615C] pt-3">
              © {new Date().getFullYear()} Dar Al-Noor Goods. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onProceedToCheckout={() => {
          setCartOpen(false);
          setActiveView('checkout');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StorefrontApp />
    </ErrorBoundary>
  );
}
