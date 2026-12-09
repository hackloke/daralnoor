// Synchronized verbatim with firebase-blueprint.json constraints
export const BLUEPRINT_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  orderNumberPattern: /^DAN-[0-9]{6}$/,
  cardLast4Pattern: /^([0-9]{4})?$/,
  displayNameMin: 1,
  displayNameMax: 100,
  emailMin: 3,
  emailMax: 160,
  phoneMin: 5,
  phoneMax: 30,
  streetMin: 3,
  streetMax: 160,
  cityMin: 1,
  cityMax: 80,
  postalCodeMin: 2,
  postalCodeMax: 24,
  countryMin: 2,
  countryMax: 80,
  productTitleMax: 140,
  variantMax: 60,
  maxLineQuantity: 20,
  maxOrderItemCount: 50,
} as const;

export function sanitizeField(value: string, maxLength: number): string {
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

export const FREE_SHIPPING_THRESHOLD_KOBO = 10000000; // ₦100,000
export const STANDARD_SHIPPING_KOBO = 500000; // ₦5,000

export function formatCurrency(kobo: number): string {
  const naira = Math.round(kobo / 100);
  return `₦${new Intl.NumberFormat('en-NG').format(naira)}`;
}

export function calculateShippingCents(subtotalCents: number): number {
  // Complimentary insured delivery on orders ₦100,000+
  if (subtotalCents <= 0) return 0;
  return subtotalCents >= FREE_SHIPPING_THRESHOLD_KOBO
    ? 0
    : STANDARD_SHIPPING_KOBO;
}

export function calculateTaxCents(subtotalCents: number): number {
  // 7.5% Nigerian VAT rounded to the nearest whole Naira (100 kobo)
  return Math.round((subtotalCents / 100) * 0.075) * 100;
}

export function generateOrderNumber(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `DAN-${num}`;
}

export interface ValidationErrors {
  [field: string]: string;
}

export function validateShippingForm(input: {
  displayName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};

  const name = sanitizeField(input.displayName, BLUEPRINT_LIMITS.displayNameMax);
  if (name.length < BLUEPRINT_LIMITS.displayNameMin) {
    errors.displayName = 'Full name is required.';
  }

  const email = sanitizeField(input.email, BLUEPRINT_LIMITS.emailMax);
  if (email.length < BLUEPRINT_LIMITS.emailMin || !email.includes('@')) {
    errors.email = 'Enter a valid email address.';
  }

  const phone = sanitizeField(input.phone, BLUEPRINT_LIMITS.phoneMax);
  if (phone.length < BLUEPRINT_LIMITS.phoneMin) {
    errors.phone = 'Enter a delivery contact number (at least 5 characters).';
  }

  const street = sanitizeField(input.street, BLUEPRINT_LIMITS.streetMax);
  if (street.length < BLUEPRINT_LIMITS.streetMin) {
    errors.street = 'Street address is required.';
  }

  const city = sanitizeField(input.city, BLUEPRINT_LIMITS.cityMax);
  if (city.length < BLUEPRINT_LIMITS.cityMin) {
    errors.city = 'City is required.';
  }

  const postalCode = sanitizeField(input.postalCode, BLUEPRINT_LIMITS.postalCodeMax);
  if (postalCode.length < BLUEPRINT_LIMITS.postalCodeMin) {
    errors.postalCode = 'Postal code is required.';
  }

  const country = sanitizeField(input.country, BLUEPRINT_LIMITS.countryMax);
  if (country.length < BLUEPRINT_LIMITS.countryMin) {
    errors.country = 'Country is required.';
  }

  return errors;
}

export function validateCardInput(cardNumber: string, expiry: string, cvc: string): ValidationErrors {
  const errors: ValidationErrors = {};
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) {
    errors.cardNumber = 'Enter a valid 16-digit card number.';
  }

  const expMatch = expiry.trim().match(/^(0[1-9]|1[0-2])\s*\/\s*([0-9]{2})$/);
  if (!expMatch) {
    errors.expiry = 'Use MM/YY format.';
  }

  const cvcDigits = cvc.replace(/\D/g, '');
  if (cvcDigits.length < 3 || cvcDigits.length > 4) {
    errors.cvc = 'Enter a 3 or 4 digit security code.';
  }

  return errors;
}
