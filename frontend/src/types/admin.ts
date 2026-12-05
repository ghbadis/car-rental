import type { BookingStatus } from "./booking";
import type { Brand, CarAvailability, CarSummary, Category, FuelType, Transmission } from "./car";

export type StaffRole = "ADMIN" | "EMPLOYEE";

export interface StaffMember {
  id: number;
  username: string;
  fullName: string;
  role: StaffRole;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface StaffRef {
  id: number;
  username: string;
  fullName: string;
}

/** Returned by login and password change; stored in localStorage. */
export interface AdminSession {
  token: string;
  /** ISO instant */
  expiresAt: string;
  user: StaffMember;
}

export interface StatusChange {
  fromStatus: BookingStatus;
  toStatus: BookingStatus;
  changedBy: StaffRef;
  changedAt: string;
}

export interface CreateStaff {
  username: string;
  fullName: string;
  password: string;
  role: StaffRole;
}

export interface UpdateStaff {
  fullName?: string;
  role?: StaffRole;
  active?: boolean;
  password?: string;
}

/** Full booking as seen by the back office (contact details are not masked). */
export interface AdminBooking {
  id: number;
  reference: string;
  status: BookingStatus;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  idDocumentNumber: string | null;
  car: CarSummary;
  pickupAt: string;
  returnAt: string;
  pickupLocation: string;
  returnLocation: string;
  rentalDays: number;
  dailyRate: number;
  totalPrice: number;
  createdAt: string;
  updatedAt: string;
  /** Staff member who made the latest status change. */
  statusChangedBy: StaffRef | null;
  statusChangedAt: string | null;
  actualPickupAt: string | null;
  actualReturnAt: string | null;
  startMileage: number | null;
  endMileage: number | null;
  distanceKm: number | null;
  /** Still out after the planned return date. */
  late: boolean;
}

export interface AdminDashboard {
  totalBookings: number;
  bookingsByStatus: Record<BookingStatus, number>;
  confirmedRevenue: number;
  collectedThisMonth: number;
  totalCars: number;
  availableCars: number;
  upcomingPickups: number;
  activeRentals: number;
  lateReturns: number;
  openIncidents: number;
  maintenanceDue: number;
  recentBookings: AdminBooking[];
}

export interface CarUpdate {
  pricePerDay?: number;
  availability?: CarAvailability;
  featured?: boolean;
}

// ---------------------------------------------------------------- cars

/** Live state of a car, derived from its availability setting and its bookings. */
export type OperationalStatus = "AVAILABLE" | "RESERVED" | "RENTED" | "MAINTENANCE" | "UNAVAILABLE";

export interface CarRef {
  id: number;
  title: string;
  plateNumber: string | null;
}

export interface AdminCar {
  id: number;
  brand: Brand;
  category: Category;
  model: string;
  trimLevel: string | null;
  year: number;
  pricePerDay: number;
  seats: number;
  doors: number;
  transmission: Transmission;
  fuelType: FuelType;
  engine: string;
  horsepower: number;
  luggageCapacity: number;
  color: string;
  airConditioning: boolean;
  availability: CarAvailability;
  operationalStatus: OperationalStatus;
  featured: boolean;
  description: string;
  mainImageUrl: string;
  images: string[];
  features: string[];
  depositAmount: number;
  minDriverAge: number;
  mileageLimitKm: number | null;
  plateNumber: string | null;
  currentMileage: number;
  nextServiceDate: string | null;
  nextServiceMileage: number | null;
  rating: number | null;
  reviewCount: number;
}

/** Body of POST/PUT /api/admin/cars (photos are managed separately). */
export interface CarForm {
  brandId: number;
  categoryId: number;
  model: string;
  trimLevel: string;
  year: number;
  pricePerDay: number;
  seats: number;
  doors: number;
  transmission: Transmission;
  fuelType: FuelType;
  engine: string;
  horsepower: number;
  luggageCapacity: number;
  color: string;
  airConditioning: boolean;
  availability: CarAvailability;
  featured: boolean;
  description: string;
  depositAmount: number;
  minDriverAge: number;
  mileageLimitKm: number | null;
  features: string[];
  plateNumber: string;
  currentMileage: number;
  nextServiceDate: string | null;
  nextServiceMileage: number | null;
}

export interface RentalHistoryItem {
  bookingId: number;
  reference: string;
  status: BookingStatus;
  customerName: string;
  customerEmail: string;
  pickupAt: string;
  returnAt: string;
  actualPickupAt: string | null;
  actualReturnAt: string | null;
  startMileage: number | null;
  endMileage: number | null;
  distanceKm: number | null;
  totalPrice: number;
  handledBy: StaffRef | null;
}

export interface CarHistory {
  car: AdminCar;
  rentals: number;
  distanceKm: number;
  revenue: number;
  bookings: RentalHistoryItem[];
  maintenance: Maintenance[];
  incidents: Incident[];
}

// ---------------------------------------------------------------- contracts & payments

export interface Contract {
  id: number;
  contractNumber: string;
  bookingId: number;
  bookingReference: string;
  customerName: string;
  car: CarRef;
  startMileage: number;
  issuedAt: string;
  issuedBy: StaffRef;
}

export type PaymentKind = "RENTAL" | "EXTRA" | "DEPOSIT" | "DEPOSIT_REFUND";
export type PaymentMethod = "CASH" | "CARD" | "TRANSFER" | "CHEQUE";

export interface Payment {
  id: number;
  bookingId: number;
  bookingReference: string;
  customerName: string;
  kind: PaymentKind;
  method: PaymentMethod;
  amount: number;
  paidAt: string;
  note: string | null;
  recordedBy: StaffRef;
}

export interface Billing {
  invoiceNumber: string;
  rentalTotal: number;
  extraCharges: number;
  totalDue: number;
  paid: number;
  balance: number;
  depositHeld: number;
  payments: Payment[];
}

export interface PaymentInput {
  kind: PaymentKind;
  method: PaymentMethod;
  amount: number;
  note?: string;
}

// ---------------------------------------------------------------- incidents & maintenance

export type IncidentType = "DAMAGE" | "ACCIDENT" | "BREAKDOWN" | "COMPLAINT" | "OTHER";
export type IncidentStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";

export interface Incident {
  id: number;
  car: CarRef;
  bookingId: number | null;
  bookingReference: string | null;
  type: IncidentType;
  status: IncidentStatus;
  title: string;
  description: string | null;
  cost: number | null;
  chargedToCustomer: boolean;
  resolution: string | null;
  reportedAt: string;
  reportedBy: StaffRef;
  resolvedAt: string | null;
  resolvedBy: StaffRef | null;
}

export interface IncidentInput {
  carId: number;
  bookingId?: number | null;
  type: IncidentType;
  title: string;
  description?: string;
  cost?: number | null;
  chargedToCustomer: boolean;
}

export interface IncidentUpdate {
  status?: IncidentStatus;
  title?: string;
  description?: string;
  cost?: number;
  chargedToCustomer?: boolean;
  resolution?: string;
}

export type MaintenanceType = "SERVICE" | "REPAIR" | "TIRES" | "INSPECTION" | "CLEANING" | "OTHER";
export type MaintenanceStatus = "SCHEDULED" | "IN_PROGRESS" | "DONE" | "CANCELLED";

export interface Maintenance {
  id: number;
  car: CarRef;
  type: MaintenanceType;
  status: MaintenanceStatus;
  description: string;
  scheduledDate: string;
  completedDate: string | null;
  mileage: number | null;
  cost: number | null;
  garage: string | null;
  createdBy: StaffRef;
  createdAt: string;
}

export interface MaintenanceInput {
  carId: number;
  type: MaintenanceType;
  description: string;
  scheduledDate: string;
  garage?: string;
  cost?: number | null;
}

export interface MaintenanceUpdate {
  status?: MaintenanceStatus;
  completedDate?: string;
  mileage?: number;
  cost?: number;
  nextServiceDate?: string;
  nextServiceMileage?: number;
}

// ---------------------------------------------------------------- notifications, customers, reports

export type NotificationType =
  | "BOOKING_CREATED"
  | "PICKUP_REMINDER"
  | "LATE_RETURN"
  | "INCIDENT_REPORTED"
  | "MAINTENANCE_DUE";

export interface AdminNotification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  bookingId: number | null;
  carId: number | null;
  createdAt: string;
  read: boolean;
}

export interface NotificationsResponse {
  unread: number;
  items: AdminNotification[];
}

export interface Customer {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  bookings: number;
  totalSpent: number;
  lastBookingAt: string;
}

export interface CustomerDetail {
  customer: Customer;
  distanceKm: number;
  bookings: AdminBooking[];
}

export interface Report {
  from: string;
  to: string;
  bookings: number;
  revenue: number;
  rentalDays: number;
  averageRentalDays: number;
  distanceKm: number;
  utilizationPercent: number;
  collected: number;
  statusBreakdown: Record<BookingStatus, number>;
  months: { month: string; bookings: number; revenue: number; rentalDays: number }[];
  topCars: { car: CarRef; bookings: number; revenue: number; rentalDays: number; distanceKm: number }[];
}
