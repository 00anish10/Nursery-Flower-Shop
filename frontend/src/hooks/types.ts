export interface Plant {
  id: number
  name: string
  latin_name: string | null
  category_id: number | null
  category_name: string | null
  category_slug: string | null
  price: number | null
  image_svg: string | null
  tags: string[] | null
  description: string | null
  care_watering: string | null
  care_light: string | null
  care_humidity: string | null
  care_temp: string | null
  care_growth: string | null
  mood: string | null
  seasonal_month: string | null
  is_featured: boolean
  stock: number
}

export interface Category {
  id: number
  name: string
  slug: string
  plant_count: number
}

export interface Workshop {
  id: number
  title: string
  status: string
  date: string | null
  time: string | null
  duration: string | null
  location: string | null
  seats_available: number | null
  price: number | null
  host_name: string
  host_role: string
  host_initials: string
  host_color: string
  description: string | null
  is_free: boolean
  has_kit: boolean
  kit_price: number | null
  viewer_count: number
}

export interface Review {
  id: number
  reviewer_initials: string
  reviewer_name: string
  rating: number
  content: string
  avatar_bg: string
}

export interface SubscriptionPlan {
  id: number
  tier: string
  price: number
  features: string[]
  icon: string
  tagline: string
  header_bg: string
  header_color: string
  cta_text: string
  cta_bg: string
  cta_color: string
  is_popular: boolean
}

export interface User {
  id: number
  name: string
  email: string
  role: string
  phone?: string
  created_at?: string
}

export interface AuthResponse {
  user: User
  token: string
}
