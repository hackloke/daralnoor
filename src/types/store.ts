export type ProductCategory = 'books' | 'materials' | 'clothing';

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  title: string;
  subtitle: string;
  category: ProductCategory;
  categoryLabel: string;
  origin: string;
  priceCents: number;
  image?: string;
  artworkVariant?: 'hadith-book' | 'history-book' | 'walnut-stand' | 'hijab-trio';
  variants: string[];
  defaultVariant: string;
  availability: string;
  description: string;
  specs: ProductSpec[];
  featured?: boolean;
}

export interface CartItem {
  product: Product;
  variant: string;
  quantity: number;
}

export interface ShippingDetails {
  displayName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

export type OrderStatus =
  | 'confirmed'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'card' | 'cod';

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  itemCount: number;
  paymentMethod: PaymentMethod;
  cardLast4: string;
  shippingName: string;
  shippingEmail: string;
  shippingPhone: string;
  shippingStreet: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingCountry: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface OrderLineItemRecord {
  id: string;
  orderId: string;
  userId: string;
  productId: string;
  title: string;
  category: ProductCategory;
  variant: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}
