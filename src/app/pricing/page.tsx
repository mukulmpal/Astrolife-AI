import type { Metadata } from "next";
import Link from "next/link";
import { DirectionANav } from "@/components/landing/direction-a/direction-a-nav";
import { DirectionAPricing, DirectionAFooter } from "@/components/landing/direction-a/direction-a-sections";
import { AiCreditPacksSection } from "@/components/pricing/AiCreditPacksSection";

export const metadata: Metadata = {
  title: "Pricing & Plans | AstroLife — Free Kundli, Pro, Elite & PDF Dossiers",
  description:
    "Explore AstroLife pricing: Free Beej Kundli tier, Pro (₹499/mo), Elite (₹1,999/mo), ₹1 instant question, single-engine PDF reports (₹49–₹149), and Master Dossiers.",
};

const MICRO_OFFERS = [
  {
    badge: "Direct Trial",
    title: "Instant Cosmic Question",
    price: "₹1",
    desc: "Verify live calculation accuracy with 1 instant Vedic AI query.",
    href: "/checkout",
    cta: "Try for ₹1",
  },
  {
    badge: "Single-Engine PDFs",
    title: "22 Specialized Reports",
    price: "₹49 – ₹149",
    desc: "Prashna, Numerology, Kundali Milan, Gemstone, Astro-Vastu & BTR.",
    href: "/reports",
    cta: "Browse Reports",
  },
  {
    badge: "Flagship Dossiers",
    title: "24-Page Master Suites",
    price: "₹499 – ₹999",
    desc: "Destiny Curve 90-Year Dossier, Raja Yoga Wealth, Sacred Union & Muhurat.",
    href: "/reports",
    cta: "Explore Suites",
  },
  {
    badge: "Human Review",
    title: "1-on-1 Astrologer Session",
    price: "₹499",
    desc: "15-minute private live reading & chart review with a senior Vedic astrologer.",
    href: "/checkout",
    cta: "Book Session",
  },
];

export default function PricingPage() {
  return (
    <div style={{ background: "var(--al-bg)", color: "var(--al-ivory)" }} className="min-h-screen">
      <DirectionANav />

      <main className="pt-24">
        <DirectionAPricing />

        <section className="px-6 pb-24 md:px-10">
          <div className="mx-auto max-w-5xl">
            <div className="mb-10 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.25em]" style={{ color: "var(--al-gold)" }}>
                Pay-Per-Report &amp; Consultations
              </p>
              <h2 className="mt-3 font-serif text-3xl md:text-4xl" style={{ color: "var(--al-ivory)" }}>
                No subscription required to start.
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {MICRO_OFFERS.map((item) => (
                <div
                  key={item.title}
                  className="flex flex-col justify-between rounded-2xl p-6"
                  style={{
                    background: "color-mix(in srgb, var(--al-surface, #141422) 55%, transparent)",
                    border: "1px solid var(--al-line)",
                  }}
                >
                  <div>
                    <span
                      className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest"
                      style={{ color: "var(--al-gold-bright)", border: "1px solid var(--al-line-strong)" }}
                    >
                      {item.badge}
                    </span>
                    <h3 className="mt-4 font-serif text-xl" style={{ color: "var(--al-ivory)" }}>
                      {item.title}
                    </h3>
                    <div className="mt-2 font-serif text-3xl" style={{ color: "var(--al-gold-bright)" }}>
                      {item.price}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--al-ivory-dim)" }}>
                      {item.desc}
                    </p>
                  </div>

                  <Link
                    href={item.href}
                    className="mt-6 inline-block w-full rounded-full py-2.5 text-center text-xs font-semibold uppercase tracking-wider transition-transform hover:scale-[1.02]"
                    style={{
                      color: "var(--al-gold)",
                      border: "1px solid var(--al-line-strong)",
                    }}
                  >
                    {item.cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        <AiCreditPacksSection />
      </main>

      <DirectionAFooter />
    </div>
  );
}
