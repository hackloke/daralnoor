import { useState } from 'react';
import type { Product } from '../types/store';

interface ProductMediaProps {
  product: Product;
  className?: string;
}

function EditorialPlate({ product }: { product: Product }) {
  const variant = product.artworkVariant;

  if (variant === 'hadith-book') {
    return (
      <div className="w-full h-full bg-[#ECEFEA] flex items-center justify-center p-8 relative overflow-hidden">
        <svg
          viewBox="0 0 360 270"
          className="w-full h-full max-w-[300px] drop-shadow-sm"
          role="img"
          aria-label={product.title}
        >
          {/* Slipcase shadow */}
          <rect x="78" y="42" width="176" height="196" rx="3" fill="#D8DDD8" />
          {/* Volume II behind */}
          <rect x="96" y="34" width="150" height="194" rx="2" fill="#214E3E" />
          <rect x="106" y="44" width="130" height="174" fill="none" stroke="#B79B62" strokeWidth="1" opacity="0.65" />
          {/* Volume I front */}
          <rect x="116" y="44" width="150" height="194" rx="2" fill="#143B2D" />
          <rect x="128" y="56" width="126" height="170" fill="none" stroke="#C6AC74" strokeWidth="1.2" />
          <rect x="134" y="62" width="114" height="158" fill="none" stroke="#C6AC74" strokeWidth="0.6" opacity="0.6" />
          {/* Eight-point star geometric emblem */}
          <g transform="translate(191, 120)" stroke="#C6AC74" fill="none" strokeWidth="1">
            <rect x="-18" y="-18" width="36" height="36" />
            <rect x="-18" y="-18" width="36" height="36" transform="rotate(45)" />
            <circle cx="0" cy="0" r="8" />
          </g>
          <text
            x="191"
            y="168"
            textAnchor="middle"
            fill="#EDE8DC"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontSize="13"
            fontWeight="600"
            letterSpacing="0.5"
          >
            Gardens of the Righteous
          </text>
          <text
            x="191"
            y="186"
            textAnchor="middle"
            fill="#C6AC74"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontSize="7.5"
            letterSpacing="1.6"
          >
            VOLUMES I &amp; II
          </text>
        </svg>
      </div>
    );
  }

  if (variant === 'history-book') {
    return (
      <div className="w-full h-full bg-[#ECEFEA] flex items-center justify-center p-8 relative overflow-hidden">
        <svg
          viewBox="0 0 360 270"
          className="w-full h-full max-w-[300px] drop-shadow-sm"
          role="img"
          aria-label={product.title}
        >
          {/* Plinth plane */}
          <rect x="60" y="216" width="240" height="18" fill="#DDE2DD" />
          {/* Quarter-cloth archival cover */}
          <rect x="108" y="34" width="144" height="186" rx="2" fill="#F5F3EE" stroke="#CFD5D0" strokeWidth="1" />
          <rect x="108" y="34" width="30" height="186" rx="2" fill="#2A3531" />
          <line x1="138" y1="34" x2="138" y2="220" stroke="#9A7B3E" strokeWidth="1.2" />
          {/* Arch frame */}
          <path
            d="M156 144 L156 98 Q195 66 234 98 L234 144 Z"
            fill="none"
            stroke="#9A7B3E"
            strokeWidth="1.2"
          />
          <circle cx="195" cy="108" r="14" fill="none" stroke="#14533C" strokeWidth="1" />
          <path d="M195 94 L195 122 M181 108 L209 108" stroke="#14533C" strokeWidth="0.7" opacity="0.5" />
          <text
            x="195"
            y="168"
            textAnchor="middle"
            fill="#141A18"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontSize="13.5"
            fontWeight="600"
          >
            Prophetic Era
          </text>
          <text
            x="195"
            y="185"
            textAnchor="middle"
            fill="#55615C"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontSize="7.5"
            letterSpacing="1.4"
          >
            CARTOGRAPHY &amp; CHRONICLE
          </text>
        </svg>
      </div>
    );
  }

  if (variant === 'walnut-stand') {
    return (
      <div className="w-full h-full bg-[#ECEFEA] flex items-center justify-center p-8 relative overflow-hidden">
        <svg
          viewBox="0 0 360 270"
          className="w-full h-full max-w-[300px]"
          role="img"
          aria-label={product.title}
        >
          {/* Architectural limestone shadow */}
          <ellipse cx="180" cy="212" rx="96" ry="12" fill="#D9DFDA" />
          {/* Interlocking walnut rahle geometry */}
          <polygon points="84,72 180,148 168,162 72,86" fill="#5D422E" />
          <polygon points="276,72 180,148 192,162 288,86" fill="#4B3423" />
          <polygon points="180,148 242,204 226,210 168,160" fill="#6F5139" />
          <polygon points="180,148 118,204 134,210 192,160" fill="#3F2B1D" />
          {/* Brass joinery pin */}
          <circle cx="180" cy="154" r="5" fill="#B79B62" />
          <circle cx="180" cy="154" r="2" fill="#7F6636" />
          {/* Subtle wood grain lines */}
          <line x1="94" y1="84" x2="156" y2="134" stroke="#7A5B42" strokeWidth="1" opacity="0.6" />
          <line x1="266" y1="84" x2="204" y2="134" stroke="#624631" strokeWidth="1" opacity="0.6" />
        </svg>
      </div>
    );
  }

  // hijab-trio or default fallback
  return (
    <div className="w-full h-full bg-[#ECEFEA] flex items-center justify-center p-8 relative overflow-hidden">
      <svg
        viewBox="0 0 360 270"
        className="w-full h-full max-w-[300px]"
        role="img"
        aria-label={product.title}
      >
        <rect x="64" y="206" width="232" height="16" fill="#DCE1DC" />
        {/* Folded textile swatch 1: Deep Slate */}
        <rect x="74" y="148" width="212" height="58" rx="4" fill="#323A38" />
        <line x1="82" y1="164" x2="278" y2="164" stroke="#46504D" strokeWidth="1" />
        {/* Folded textile swatch 2: Limestone */}
        <rect x="86" y="100" width="188" height="54" rx="4" fill="#DDDCD5" />
        <line x1="94" y1="116" x2="266" y2="116" stroke="#CAC8BF" strokeWidth="1" />
        {/* Folded textile swatch 3: Silver Sage */}
        <rect x="98" y="54" width="164" height="52" rx="4" fill="#A6B4AC" />
        <line x1="106" y1="70" x2="254" y2="70" stroke="#92A198" strokeWidth="1" />
        {/* Woven linen ribbon tie */}
        <rect x="164" y="48" width="32" height="160" fill="#F4F4F0" opacity="0.92" />
        <line x1="164" y1="48" x2="164" y2="208" stroke="#D3D8D4" strokeWidth="1" />
        <line x1="196" y1="48" x2="196" y2="208" stroke="#D3D8D4" strokeWidth="1" />
      </svg>
    </div>
  );
}

export function ProductMedia({ product, className = '' }: ProductMediaProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!product.image || imgFailed) {
    return (
      <div className={`w-full h-full overflow-hidden ${className}`}>
        <EditorialPlate product={product} />
      </div>
    );
  }

  return (
    <div className={`w-full h-full overflow-hidden bg-[#ECEFEA] ${className}`}>
      <img
        src={product.image}
        alt={product.title}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
