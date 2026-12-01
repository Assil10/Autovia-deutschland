export interface ManufacturerBrief {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  vehicle_count: number;
}

export interface ModelBrief {
  id: string;
  name: string;
  slug: string;
  body_type: string | null;
  year_from: number | null;
  year_to: number | null;
}

export interface DealerBrief {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  city: string | null;
  postal_code: string | null;
  phone: string | null;
  rating: number;
  verification_status: string;
}

export interface VehicleImage {
  id: string;
  url: string;
  alt: string | null;
  sort_order: number;
  is_primary: boolean;
  is_illustrative: boolean;
}

export interface Feature {
  id: string;
  name: string;
  slug: string;
  category: string;
  icon: string | null;
}

export interface VehicleCard {
  id: string;
  title: string;
  variant: string | null;
  condition: "new" | "used";
  price: number;
  mileage_km: number;
  first_registration: string | null;
  registration_year: number | null;
  fuel_type: string;
  transmission: string;
  body_type: string;
  power_ps: number;
  power_kw: number;
  location_city: string;
  location_postal_code: string;
  manufacturer: ManufacturerBrief;
  model: ModelBrief;
  dealer: DealerBrief;
  primary_image: string | null;
  images: VehicleImage[];
  is_featured: boolean;
  status: string;
  created_at: string;
  is_favorite: boolean;
  is_illustrative: boolean;
  market_price: number | null;
  below_market: boolean;
}

export interface VehicleDetail extends VehicleCard {
  description: string | null;
  engine_displacement_cc: number | null;
  fuel_consumption_l: number | null;
  co2_emissions_g: number | null;
  doors: number;
  seats: number;
  color: string | null;
  features: Feature[];
  views_count: number;
  published_at: string | null;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface Manufacturer extends ManufacturerBrief {
  country: string | null;
  description: string | null;
  founded_year: number | null;
  is_popular: boolean;
  vehicle_count: number;
  model_count: number;
}

export interface Dealer extends DealerBrief {
  description: string | null;
  street: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  opening_hours: Record<string, string>;
  review_count: number;
  is_featured: boolean;
  vehicle_count: number;
}

export interface CustomerProfile {
  phone: string | null;
  street: string | null;
  postal_code: string | null;
  city: string | null;
  preferred_contact: string;
  newsletter_opt_in: boolean;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: "customer" | "dealer" | "admin";
  is_active: boolean;
  created_at: string;
  profile?: CustomerProfile | null;
  dealer_slug?: string | null;
  dealer_status?: string | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface FilterOptions {
  manufacturers: ManufacturerBrief[];
  fuel_types: string[];
  transmissions: string[];
  body_types: string[];
  cities: string[];
  price_min: number;
  price_max: number;
  year_min: number;
  year_max: number;
}

export interface SavedSearch {
  id: string;
  name: string;
  filters: Record<string, string>;
  result_count: number;
  created_at: string;
}

export interface Favorite {
  id: string;
  vehicle: VehicleCard;
  created_at: string;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: string;
  created_at: string;
  vehicle: { id: string; title: string; price: number; primary_image: string | null } | null;
  dealer_name: string | null;
}

export interface FinancingMonth {
  month: number;
  interest: number;
  principal: number;
  balance: number;
}

export interface FinancingResult {
  price: number;
  down_payment: number;
  loan_amount: number;
  monthly_installment: number;
  total_repayment: number;
  total_interest: number;
  months: number;
  annual_rate: number;
  schedule: FinancingMonth[];
  disclaimer: string;
}

export interface AiCriteria {
  query?: string | null;
  manufacturer?: string | null;
  model?: string | null;
  body_type?: string | null;
  fuel_type?: string | null;
  transmission?: string | null;
  condition?: string | null;
  price_min?: number | null;
  price_max?: number | null;
  mileage_max?: number | null;
  year_min?: number | null;
  power_min?: number | null;
  city?: string | null;
}

export interface AiChatResponse {
  conversation_id: string;
  reply: string;
  vehicles: VehicleCard[];
  criteria: AiCriteria;
  suggestions: string[];
  provider: "local" | "openai";
}

export interface AdminOverview {
  users_total: number;
  customers_total: number;
  dealers_total: number;
  dealers_pending: number;
  vehicles_total: number;
  vehicles_published: number;
  vehicles_sold: number;
  inquiries_total: number;
  inquiries_new: number;
  favorites_total: number;
  views_total: number;
  open_reports: number;
  monthly_listings: { month: string; label: string; count: number }[];
  monthly_inquiries: { month: string; label: string; count: number }[];
  top_manufacturers: { name: string; count: number }[];
  top_dealers: { name: string; count: number }[];
}

export interface DealerDashboard {
  dealer: {
    id: string;
    name: string;
    slug: string;
    verification_status: string;
    rating: number;
  };
  stats: {
    published: number;
    draft: number;
    reserved: number;
    sold: number;
    archived: number;
    total: number;
    views: number;
    inquiries_total: number;
    inquiries_new: number;
  };
  recent_inquiries: {
    id: string;
    name: string;
    email: string;
    message: string;
    status: string;
    created_at: string;
    vehicle_title: string | null;
  }[];
  recent_vehicles: PortalVehicle[];
}

export interface PortalVehicle {
  id: string;
  title: string;
  variant: string | null;
  price: number;
  mileage_km: number;
  condition: string;
  status: string;
  views_count: number;
  primary_image: string | null;
  created_at: string;
  manufacturer: string;
  model: string;
  location_city: string;
}
