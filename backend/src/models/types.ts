export interface Plant {
  id: number;
  name: string;
  latin_name: string | null;
  category_id: number | null;
  category_name?: string;
  category_slug?: string;
  price: number | null;
  image_svg: string | null;
  tags: string[] | null;
  description: string | null;
  care_watering: string | null;
  care_light: string | null;
  care_humidity: string | null;
  care_temp: string | null;
  care_growth: string | null;
  mood: string | null;
  seasonal_month: string | null;
  is_featured: boolean;
  stock: number;
  created_at: Date;
  updated_at: Date;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  plant_count?: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: 'customer' | 'admin';
  created_at: Date;
}

export interface Workshop {
  id: number;
  title: string;
  status: 'LIVE' | 'Upcoming' | 'Monthly' | 'Past' | 'Cancelled';
  date: Date | null;
  time: string | null;
  duration: string | null;
  location: string | null;
  seats_available: number | null;
  price: number | null;
  host_name: string;
  host_role: string;
  host_initials: string;
  host_color: string;
  description: string | null;
  is_free: boolean;
  has_kit: boolean;
  kit_price: number | null;
  viewer_count: number;
}

export interface Review {
  id: number;
  user_id: number;
  plant_id: number;
  reviewer_initials: string;
  reviewer_name: string;
  rating: number;
  content: string;
  avatar_bg: string | null;
  created_at: Date;
}

export interface SubscriptionPlan {
  id: number;
  tier: 'Seed' | 'Bloom' | 'Garden';
  price: number;
  features: string[];
  icon: string;
  tagline: string;
  header_bg: string;
  header_color: string;
  cta_text: string;
  cta_bg: string;
  cta_color: string;
  is_popular: boolean;
}

export interface UserSubscription {
  id: number;
  user_id: number;
  plan_id: number;
  tier?: string;
  price?: number;
  features?: string[];
  icon?: string;
  start_date: Date;
  next_delivery: Date | null;
  status: 'active' | 'paused' | 'cancelled' | 'expired';
}

export interface Order {
  id: number;
  user_id: number;
  total: number;
  status: string;
  shipping_address_id: number | null;
  order_date: Date;
  items?: OrderItem[];
}

export interface OrderItem {
  id: number;
  order_id: number;
  plant_id: number;
  quantity: number;
  price: number;
  name?: string;
  image_svg?: string;
}

export interface CartItem {
  id: number;
  user_id?: number;
  session_id?: string;
  plant_id: number;
  variety_id?: number;
  quantity: number;
  name?: string;
  price?: string;
  image_svg?: string;
  stock?: number;
}

export interface CartResponse {
  items: CartItem[];
  total: number;
}

export interface Contact {
  id: number;
  name: string;
  email: string;
  message: string;
  status: 'unread' | 'read' | 'replied';
  created_at: Date;
}

export interface Newsletter {
  id: number;
  email: string;
  subscribed_at: Date;
  is_active: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
