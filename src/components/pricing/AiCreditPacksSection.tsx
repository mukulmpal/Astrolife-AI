"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AI_CREDIT_PACKS, B2B_API_TIERS, type SupportedCurrency } from "@/lib/plans";

export function AiCreditPacksSection() {
  const [currency, setCurrency] = useState<SupportedCurrency>("INR");

  return (
    <section className="px-6 pb-24 md:px-10">
      <div className="mx-auto max-w-5xl space-y-16">
        {/* Non-Expiring AI Credit Packs */}
        <div>
          <div className="mb-8 flex flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em]" style={{ color: "var(--al-gold)" }}>
                Non-Expiring AI Credit Packs
              </p>
              <h2 className="mt-2 font-serif text-3xl md:text-4xl" style={{ color: "var(--al-ivory)" }}>
                Top up AI questions anytime — credits never expire.
              </h2>
            </div>

            <div
              className="inline-flex rounded-full p-1"
              style={{ border: "1px solid var(--al-line-strong)", background: "rgba(255,255,255,0.03)" }}
            >
              {(["INR", "USD"] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setCurrency(curr)}
                  className="cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition"
                  style={{
                    background: currency === curr ? "var(--al-gold)" : "transparent",
                    color: currency === curr ? "var(--al-bg)" : "var(--al-ivory-dim)",
                  }}
                >
                  {curr === "INR" ? "₹ INR" : "$ USD"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {Object.values(AI_CREDIT_PACKS).map((pack) => (
              <div
                key={pack.id}
                className="flex flex-col justify-between rounded-2xl p-6"
                style={{
                  background: "color-mix(in srgb, var(--al-surface, #141422) 60%, transparent)",
                  border: pack.id === "pack_30" ? "1px solid var(--al-line-strong)" : "1px solid var(--al-line)",
                }}
              >
                <div>
                  <span
                    className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest"
                    style={{ color: "var(--al-gold-bright)", border: "1px solid var(--al-line-strong)" }}
                  >
                    {pack.badge}
                  </span>
                  <h3 className="mt-4 font-serif text-xl" style={{ color: "var(--al-ivory)" }}>
                    {pack.name}
                  </h3>
                  <div className="mt-2 font-serif text-3xl" style={{ color: "var(--al-gold-bright)" }}>
                    {currency === "USD" ? pack.usdDisplay : pack.inrDisplay}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--al-ivory-dim)" }}>
                    {pack.description}
                  </p>
                </div>

                <Link
                  href={`/dashboard/upgrade?pack=${pack.id}&currency=${currency}`}
                  className="mt-6 inline-block w-full rounded-full py-2.5 text-center text-xs font-semibold uppercase tracking-wider transition-transform hover:scale-[1.02]"
                  style={{
                    background: pack.id === "pack_30" ? "linear-gradient(180deg, var(--al-gold-bright), var(--al-gold))" : "transparent",
                    color: pack.id === "pack_30" ? "var(--al-bg)" : "var(--al-gold)",
                    border: pack.id === "pack_30" ? "none" : "1px solid var(--al-line-strong)",
                  }}
                >
                  Buy {pack.credits} Credits
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* B2B White-Label & REST API Tiers */}
        <div>
          <div className="mb-8 text-center md:text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.25em]" style={{ color: "var(--al-gold)" }}>
              B2B &amp; Developer API
            </p>
            <h2 className="mt-2 font-serif text-3xl" style={{ color: "var(--al-ivory)" }}>
              White-label vector PDFKit &amp; Shastric JSON APIs
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {B2B_API_TIERS.map((tier) => (
              <div
                key={tier.id}
                className="flex flex-col justify-between rounded-2xl p-6"
                style={{
                  background: "color-mix(in srgb, var(--al-surface, #141422) 55%, transparent)",
                  border: "1px solid var(--al-line)",
                }}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-serif text-xl" style={{ color: "var(--al-ivory)" }}>
                      {tier.name}
                    </h3>
                    <span className="font-serif text-xl" style={{ color: "var(--al-gold-bright)" }}>
                      {currency === "USD" ? tier.usdMonthly : tier.inrMonthly}
                    </span>
                  </div>
                  <div className="mt-1 text-xs uppercase tracking-wider" style={{ color: "var(--al-gold)" }}>
                    {tier.quota}
                  </div>
                  <ul className="mt-4 space-y-2 text-sm" style={{ color: "var(--al-ivory-dim)" }}>
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <span style={{ color: "var(--al-gold)" }}>✦</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/contact"
                  className="mt-6 inline-block w-full rounded-full py-2.5 text-center text-xs font-semibold uppercase tracking-wider transition-transform hover:scale-[1.02]"
                  style={{ color: "var(--al-gold)", border: "1px solid var(--al-line-strong)" }}
                >
                  Request API Access
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
