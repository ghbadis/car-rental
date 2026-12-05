export const SITE = {
  name: "CarRental",
  phone: "+1 (555) 014-2290",
  phoneHref: "tel:+15550142290",
  email: "reservations@carrental.example",
  address: "128 Ocean Drive, Suite 4, Miami, FL 33139",
  hours: "Every day, 7:00 – 22:00",
};

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/cars", label: "Cars" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

/** Agency branches offered for pickup / return. */
export const LOCATIONS = [
  "Airport – Arrivals Terminal",
  "Downtown Office – 128 Ocean Drive",
  "Central Train Station",
  "Beach Resort District Office",
  "Business District – Financial Center",
] as const;

/** Pickup/return times offered in the booking form (agency opening hours). */
export const TIME_SLOTS = Array.from({ length: 31 }, (_, i) => {
  const minutes = 7 * 60 + i * 30; // 07:00 -> 22:00
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${h}:${m}`;
});

export const PRICE_RANGE = { min: 0, max: 200, step: 5 } as const;
