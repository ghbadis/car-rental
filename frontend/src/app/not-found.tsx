import Link from "next/link";
import { Suspense } from "react";
import { CarFront } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { NavbarFallback } from "@/components/layout/NavbarFallback";
import { Footer } from "@/components/layout/Footer";

export default function NotFound() {
  return (
    <>
      <Suspense fallback={<NavbarFallback />}>
        <Navbar />
      </Suspense>
      <main className="flex flex-1 flex-col">
    <section className="flex flex-1 items-center justify-center bg-surface px-4 py-24">
      <div className="max-w-md text-center">
        <span className="mx-auto mb-6 grid size-20 place-items-center rounded-full bg-brand-50 text-brand">
          <CarFront className="size-10" />
        </span>
        <p className="font-heading text-6xl font-extrabold text-brand">404</p>
        <h1 className="mt-2 font-heading text-2xl font-bold text-navy">Wrong turn!</h1>
        <p className="mt-2 text-ink-muted">The page you are looking for doesn&apos;t exist or has been moved.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white shadow-brand hover:bg-brand-600">
            Back to home
          </Link>
          <Link href="/cars" className="rounded-full border border-navy/15 bg-white px-6 py-3 text-sm font-semibold text-navy hover:border-navy/40">
            Browse cars
          </Link>
        </div>
      </div>
    </section>
      </main>
      <Footer />
    </>
  );
}
