import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import type { ProductCategory } from '../types/store';

export type ActiveView = 'storefront' | 'product' | 'checkout' | 'account';

interface NavbarProps {
  activeView: ActiveView;
  activeCategory: 'all' | ProductCategory;
  cartCount: number;
  onSelectCategory: (category: 'all' | ProductCategory) => void;
  onOpenAccount: () => void;
  onOpenCart: () => void;
  onGoHome: () => void;
}

export function Navbar({
  activeView,
  activeCategory,
  cartCount,
  onSelectCategory,
  onOpenAccount,
  onOpenCart,
  onGoHome,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: {
    label: string;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      label: 'Catalog',
      active: activeView === 'storefront' && activeCategory === 'all',
      onClick: () => {
        onSelectCategory('all');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Books',
      active: activeView === 'storefront' && activeCategory === 'books',
      onClick: () => {
        onSelectCategory('books');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Materials',
      active: activeView === 'storefront' && activeCategory === 'materials',
      onClick: () => {
        onSelectCategory('materials');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Clothing',
      active: activeView === 'storefront' && activeCategory === 'clothing',
      onClick: () => {
        onSelectCategory('clothing');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Account',
      active: activeView === 'account',
      onClick: () => {
        onOpenAccount();
        setMobileMenuOpen(false);
      },
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#F8F9F8]/95 backdrop-blur-sm border-b border-[#E2E6E3]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            onGoHome();
            setMobileMenuOpen(false);
          }}
          className="font-display text-2xl font-semibold tracking-tight text-[#141A18] hover:text-[#14533C] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14533C]"
        >
          Dar Al-Noor
        </button>

        {/* Zone 2: 5 Concise Single-Line Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14533C] ${
                item.active
                  ? 'text-[#141A18] border-[#14533C]'
                  : 'text-[#55615C] border-transparent hover:text-[#141A18] hover:border-[#C5CEC8]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag, ${cartCount} items`}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#14533C] text-white text-sm font-medium hover:bg-[#0E3D2C] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14533C]"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Bag</span>
            <span className="font-mono text-xs tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 text-[#141A18] hover:text-[#14533C] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-[#E2E6E3] bg-[#F8F9F8] px-6 py-4 flex flex-col gap-1"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`text-left py-3 px-2 text-sm font-medium border-b border-[#E2E6E3]/60 last:border-b-0 ${
                item.active ? 'text-[#14533C]' : 'text-[#55615C]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
