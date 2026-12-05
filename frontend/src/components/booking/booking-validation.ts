import { combineDateTime } from "@/lib/pricing";

export interface BookingFormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  idDocumentNumber: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  pickupLocation: string;
  returnLocation: string;
  sameReturnLocation: boolean;
  website: string;
}

export type BookingFormErrors = Partial<Record<keyof BookingFormValues, string>>;

const NAME_RE = /^\p{L}[\p{L} '\-.]*$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9 ()-]{8,20}$/;
const ID_RE = /^[A-Za-z0-9\- ]*$/;
const MIN_LEAD_MS = 60 * 60 * 1000;

/** Client-side validation mirroring the backend rules (the backend re-validates everything). */
export function validateBooking(v: BookingFormValues, maxRentalDays: number): BookingFormErrors {
  const e: BookingFormErrors = {};
  const required = (key: keyof BookingFormValues, label: string) => {
    if (typeof v[key] === "string" && !(v[key] as string).trim()) e[key] = `${label} is required`;
  };

  required("firstName", "First name");
  required("lastName", "Last name");
  required("email", "Email");
  required("phone", "Phone number");
  required("pickupDate", "Pickup date");
  required("pickupTime", "Pickup time");
  required("returnDate", "Return date");
  required("returnTime", "Return time");
  required("pickupLocation", "Pickup location");
  if (!v.sameReturnLocation) required("returnLocation", "Return location");

  if (!e.firstName && (!NAME_RE.test(v.firstName.trim()) || v.firstName.trim().length > 60))
    e.firstName = "Please enter a valid first name";
  if (!e.lastName && (!NAME_RE.test(v.lastName.trim()) || v.lastName.trim().length > 60))
    e.lastName = "Please enter a valid last name";
  if (!e.email && (!EMAIL_RE.test(v.email.trim()) || v.email.trim().length > 120))
    e.email = "Please enter a valid email address";
  if (!e.phone && !PHONE_RE.test(v.phone.trim())) e.phone = "Please enter a valid phone number";
  if (v.idDocumentNumber && (!ID_RE.test(v.idDocumentNumber) || v.idDocumentNumber.length > 30))
    e.idDocumentNumber = "Use letters, numbers and dashes only (max 30)";

  const pickup = combineDateTime(v.pickupDate, v.pickupTime);
  const ret = combineDateTime(v.returnDate, v.returnTime);
  if (pickup && !e.pickupDate && pickup.getTime() < Date.now() + MIN_LEAD_MS) {
    e.pickupDate = "Pickup must be at least 1 hour from now";
  }
  if (pickup && ret && !e.returnDate) {
    if (ret.getTime() <= pickup.getTime()) {
      e.returnDate = "Return date must be after the pickup date";
    } else if (Math.ceil((ret.getTime() - pickup.getTime()) / 86_400_000) > maxRentalDays) {
      e.returnDate = `The maximum rental duration is ${maxRentalDays} days`;
    }
  }
  return e;
}

/** Maps backend field names to form fields. */
export function mapServerErrors(fieldErrors: Record<string, string>): BookingFormErrors {
  const map: Record<string, keyof BookingFormValues> = {
    pickupAt: "pickupDate",
    returnAt: "returnDate",
  };
  const out: BookingFormErrors = {};
  for (const [k, msg] of Object.entries(fieldErrors)) {
    const key = (map[k] ?? k) as keyof BookingFormValues;
    out[key] = msg;
  }
  return out;
}
