export type Transmission = "AUTOMATIC" | "MANUAL";
export type FuelType = "PETROL" | "DIESEL" | "HYBRID" | "ELECTRIC";
export type CarAvailability = "AVAILABLE" | "UNAVAILABLE" | "MAINTENANCE";
export type CarSort = "POPULARITY" | "PRICE_ASC" | "PRICE_DESC" | "RATING" | "NEWEST";

export interface Brand {
  id: number;
  name: string;
  slug: string;
  country: string | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
}

export interface CarSummary {
  id: number;
  brand: Brand;
  category: Category;
  model: string;
  trimLevel: string | null;
  year: number;
  pricePerDay: number;
  seats: number;
  transmission: Transmission;
  fuelType: FuelType;
  engine: string;
  availability: CarAvailability;
  rating: number | null;
  reviewCount: number;
  featured: boolean;
  mainImageUrl: string;
}

export interface RentalConditions {
  depositAmount: number;
  minDriverAge: number;
  /** null = unlimited mileage */
  mileageLimitKmPerDay: number | null;
  maxRentalDays: number;
}

export interface CarDetail extends CarSummary {
  doors: number;
  horsepower: number;
  luggageCapacity: number;
  color: string;
  airConditioning: boolean;
  description: string;
  images: string[];
  features: string[];
  rentalConditions: RentalConditions;
}

/** A period during which a car is already booked (no customer data). */
export interface BookedPeriod {
  pickupAt: string;
  returnAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface CarFiltersState {
  search: string;
  category: string;
  brands: string[];
  transmission: Transmission | "";
  fuelTypes: FuelType[];
  minPrice: number | null;
  maxPrice: number | null;
  availableOnly: boolean;
  sort: CarSort;
  page: number;
}
