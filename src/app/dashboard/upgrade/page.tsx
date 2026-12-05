"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AI_CREDIT_PACKS, type SupportedCurrency } from "@/lib/plans";

const PLANS = [
  {
    id: "free",
    name: "🌱 Basic (The Seed / Beej)",
    price: "₹0",
    period: "forever",
    highlight: false,
    color: "#16a34a",
    features: [
      "The Seed / Foundation Tier",
      "Foundational Janam Kundli",
      "Health & Vitality (Medical Astrology) — 100% Free",
      "5 AI Questions / month",
      "Daily Horoscope Card",
      "Core Yogas & Lagna Analysis",
      "Panchang & Planetary Positions",
    ],
    cta: "Current Plan (Active)",
    disabled: true,
  },
  {
    id: "premium",
    name: "Pro 👑",
    price: "₹499",
    period: "/ month",
    highlight: true,
    color: "#c8a030",
    features: [
      "Unlimited AI Chat — All Agents",
      "Special Lagnas & Numerology",
      "Gemstones & Classical Remedies",
      "Full Dasha + KP + Lal Kitab + Palmistry",
      "Transit Purchase Timing",
      "PDF Exports — No Watermark",
      "Advanced PDF Reports",
    ],
    cta: "Upgrade to Pro 👑",
    disabled: false,
  },
  {
    id: "elite",
    name: "Elite 💎",
    price: "₹1,999",
    period: "/ month",
    highlight: false,
    color: "#a855f7",
    features: [
      "Everything in Pro",
      "Transits (Gochar Engine) & Jaimini Sutras",
      "Divisional Charts (D-1 to D-60 Shodashvarga)",
      "Marriage Timing Scanner (Classical 8-Param)",
      "Astro-Vastu & Astro-Tattoo",
      "Astro-Sound Therapy (Binaural Beats)",
      "Birth Time Rectification (BTR Engine)",
    ],
    cta: "Upgrade to Elite 💎",
    disabled: false,
  },
];

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: unknown) => void) => void;
    };
  }
}

export default function UpgradePage() {
  const [currency, setCurrency] = useState<SupportedCurrency>("INR");
  const [loading, setLoading] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const supabase = createClient();
  const router = useRouter();

  const planDisplayPrices: Record<string, string> =
    currency === "USD"
      ? { free: "$0", premium: "$9.99", elite: "$29.99" }
      : { free: "₹0", premium: "₹499", elite: "₹1,999" };

  const loadRazorpay = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (window.Razorpay) { resolve(true); return; }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleUpgrade = async (planId: string) => {
    if (planId === "free") return;
    setStatusMessage(null);
    setLoading(planId);

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }

      // Load Razorpay script
      const loaded = await loadRazorpay();
      if (!loaded) { setStatusMessage("Payment window load nahi hua. Please try again."); return; }

      // Create order
      const res = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId, currency }),
      });
      const order = await res.json();
      if (order.error) throw new Error(order.error);

      // Open Razorpay checkout
      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "AstroLife",
        description: order.description,
        order_id: order.orderId,
        image: "/logo.png",
        prefill: {
          name: user.user_metadata?.full_name || "",
          email: user.email || "",
          contact: user.phone || "",
        },
        theme: { color: "#c8a030" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/payment/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...response, plan: planId }),
            });
            const result = await verifyRes.json();
            if (verifyRes.ok && result.success) {
              setSuccess(true);
              setTimeout(() => window.location.href = "/dashboard", 2500);
              return;
            }
            setStatusMessage(verifyRes.status === 409 ? result.error : "Payment verify nahi ho paya. Payment dobara karne se pehle support se contact karein.");
          } catch {
            setStatusMessage("Payment confirmation abhi available nahi hai. Dashboard check karein aur payment dobara karne se pehle support se contact karein.");
          }
        },
        modal: {
          ondismiss: () => {
            setStatusMessage("Payment cancel kiya gaya. Aap jab chahein dubara try kar sakte hain.");
            setLoading(null);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (response: unknown) => {
        const failure = response as { error?: { description?: string } };
        console.error("Payment failed event:", failure?.error);
        setStatusMessage(failure?.error?.description || "Payment process fail ho gaya. Please try again.");
        setLoading(null);
      });
      rzp.open();

    } catch (error) {
      console.error("Payment error:", error);
      setStatusMessage("Kuch error aa gaya. Please try again.");
    }
    setLoading(null);
  };

  if (success) {
    return (
      <>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Outfit:wght@400;500;600&display=swap');
          *{margin:0;padding:0;box-sizing:border-box}
          body{background:#FAF7F2;font-family:'Outfit',sans-serif;color:#1A1A1A}
          body{background:#FAF7F2;font-family:var(--font-outfit),'Outfit',sans-serif;color:#1A1A1A}
          @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
          @keyframes pulse{0%,100%{box-shadow:0 0 20px rgba(200,160,48,0.3)}50%{box-shadow:0 0 50px rgba(200,160,48,0.7)}}
        `}</style>
        <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", textAlign:"center", padding:24 }}>
          <div style={{ animation:"fadeUp 0.8s ease" }}>
            <div style={{ width:100, height:100, borderRadius:"50%", background:"linear-gradient(135deg,#3c2880,#c8a030)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:48, margin:"0 auto 32px", animation:"pulse 2s infinite" }}>
              ✦
            </div>
            <div style={{ fontFamily:"Cormorant Garamond, serif", fontSize:36, fontWeight:600, color:"#1A1A1A", marginBottom:12 }}>
              Welcome to <em style={{color:"#c8a030"}}>Premium!</em>
            </div>
            <div style={{ fontSize:15, color:"#6B635B", marginBottom:8 }}>
              Payment successful. Your cosmic universe is unlocked.
            </div>
            <div style={{ fontSize:13, color:"#6B635B" }}>Redirecting to dashboard...</div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Outfit:wght@300;400;500;600&display=swap');
        *,*::before,*::after{margin:0;padding:0;box-sizing:border-box}
        body{background:#FAF7F2;color:#1A1A1A;font-family:'Outfit',sans-serif;min-height:100vh;-webkit-font-smoothing:antialiased}
        .serif{font-family:'Cormorant Garamond',Georgia,serif}
        body{background:#FAF7F2;color:#1A1A1A;font-family:var(--font-outfit),'Outfit',sans-serif;min-height:100vh;-webkit-font-smoothing:antialiased}
        .serif{font-family:var(--font-cormorant),'Cormorant Garamond',Georgia,serif}
        ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-track{background:#FAF7F2}::-webkit-scrollbar-thumb{background:#c8a030;border-radius:2px}

        .page{max-width:1100px;margin:0 auto;padding:48px 32px}

        /* HEADER */
        .page-tag{font-size:10px;letter-spacing:2.5px;text-transform:uppercase;color:#c8a030;margin-bottom:12px;text-align:center}
        .page-title{font-family:'Cormorant Garamond',serif;font-size:clamp(36px,48px,56px);font-weight:600;color:#1A1A1A;text-align:center;line-height:1.1;margin-bottom:14px}
        .page-title em{font-style:italic;color:#c8a030}
        .page-sub{font-size:16px;color:#6B635B;text-align:center;margin-bottom:60px;line-height:1.7}

        /* PLANS GRID */
        .plans-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-bottom:60px}

        /* PLAN CARD */
        .plan{background:#FFFFFF;border:1px solid #FFFFFF;border-radius:20px;padding:36px 32px;position:relative;transition:transform 0.3s,border-color 0.3s}
        .plan:hover{transform:translateY(-4px)}
        .plan.highlight{border-color:rgba(200,160,48,0.4);background:linear-gradient(160deg,rgba(200,160,48,0.05),#FFFFFF)}
        .popular-badge{position:absolute;top:-13px;left:50%;transform:translateX(-50%);background:linear-gradient(135deg,#c8a030,#a07820);color:#FAF7F2;font-size:10px;font-weight:700;padding:5px 16px;border-radius:100px;letter-spacing:1.5px;text-transform:uppercase;white-space:nowrap}
        .plan-tier{font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#6B635B;margin-bottom:14px}
        .plan-price{font-family:'Cormorant Garamond',serif;font-size:52px;font-weight:600;color:#1A1A1A;line-height:1;margin-bottom:4px}
        .plan-period{font-size:14px;color:#6B635B;margin-bottom:28px}
        .plan-divider{height:1px;background:#FFFFFF;margin-bottom:24px}
        .plan-features{list-style:none;display:flex;flex-direction:column;gap:12px;margin-bottom:32px}
        .plan-feature{display:flex;align-items:flex-start;gap:10px;font-size:13.5px;color:#4A4238;line-height:1.5}
        .feat-dot{color:#c8a030;font-size:10px;margin-top:3px;flex-shrink:0}
        .plan-btn{width:100%;padding:15px;border-radius:12px;font-size:14px;font-weight:600;cursor:pointer;transition:all 0.25s;font-family:'Outfit',sans-serif;border:none;letter-spacing:0.3px;display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px}
        .btn-gold{background:linear-gradient(135deg,#c8a030,#a07820);color:#FAF7F2}
        .btn-gold:hover:not(:disabled){box-shadow:0 10px 28px rgba(200,160,48,0.4);transform:translateY(-2px);filter:brightness(1.08)}
        .btn-outline{background:transparent;border:1px solid #FFFFFF !important;color:#6B635B;cursor:default}
        .btn-purple{background:linear-gradient(135deg,#B8860B,#8C6508);color:#fff}
        .btn-purple:hover:not(:disabled){box-shadow:0 10px 28px rgba(184,134,11,0.3);transform:translateY(-2px)}
        .plan-btn:disabled{opacity:0.6;cursor:not-allowed;transform:none !important}

        /* FEATURES COMPARISON */
        .compare{background:#FFFFFF;border:1px solid #FFFFFF;border-radius:20px;padding:36px;margin-bottom:40px}
        .compare-title{font-family:'Cormorant Garamond',serif;font-size:24px;font-weight:600;color:#1A1A1A;margin-bottom:24px}
        .compare-row{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:16px;padding:12px 0;border-bottom:1px solid #FFFFFF;align-items:center;font-size:13px}
        .compare-row:last-child{border-bottom:none}
        .compare-header{font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:#6B635B;padding-bottom:16px;border-bottom:1px solid #FFFFFF}
        .compare-feature{color:#6B635B}
        .check-yes{color:#c8a030;font-size:16px;text-align:center}
        .check-no{color:#6B635B;font-size:16px;text-align:center}

        /* FAQ */
        .faq{margin-bottom:40px}
        .faq-title{font-family:'Cormorant Garamond',serif;font-size:28px;font-weight:600;color:#1A1A1A;margin-bottom:24px;text-align:center}
        .faq-item{background:#FFFFFF;border:1px solid #FFFFFF;border-radius:12px;padding:20px 24px;margin-bottom:10px}
        .faq-q{font-size:14px;font-weight:500;color:#4A4238;margin-bottom:8px}
        .faq-a{font-size:13px;color:#6B635B;line-height:1.7}

        /* GUARANTEE */
        .guarantee{text-align:center;padding:32px;background:rgba(200,160,48,0.04);border:1px solid rgba(200,160,48,0.15);border-radius:16px;margin-bottom:40px}
        .guarantee-icon{font-size:40px;margin-bottom:12px}
        .guarantee-title{font-family:'Cormorant Garamond',serif;font-size:22px;color:#1A1A1A;margin-bottom:8px}
        .guarantee-text{font-size:13px;color:#6B635B;line-height:1.7}
        .value-strip{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:-24px 0 44px}
        .value-card{background:#FFFFFF;border:1px solid #FFFFFF;border-radius:14px;padding:14px 16px}
        .value-k{font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#6B635B;margin-bottom:6px}
        .value-v{font-size:13px;color:#4A4238;line-height:1.5}
        .status-banner{margin:0 auto 20px;max-width:780px;background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.25);padding:10px 14px;border-radius:10px;color:#fcd34d;font-size:13px}
        .mobile-cta{display:none}

        @media(max-width:900px){
          .plans-grid{grid-template-columns:1fr}
          .compare{display:none}
          .page{padding:32px 20px}
          .value-strip{grid-template-columns:1fr}
          .page-title{font-size:38px}
          .page-sub{font-size:14px;margin-bottom:28px}
          .plan{padding:24px 20px;border-radius:16px}
          .plan-price{font-size:44px}
          .plan-feature{font-size:13px}
          .faq-item{padding:16px}
          .mobile-cta{display:block;position:sticky;bottom:calc(66px + env(safe-area-inset-bottom, 0px));z-index:20;padding-top:10px}
          .mobile-cta .plan-btn{box-shadow:0 8px 30px rgba(200,160,48,0.35)}
        }
      `}</style>

      <div className="page">
        {/* HEADER */}
        <div className="page-tag">✦ Upgrade Your Journey</div>
        <h1 className="page-title serif">
          Unlock Your Full<br /><em>Cosmic Universe</em>
        </h1>
        <p className="page-sub">
          Start free. Upgrade or buy non-expiring AI credits in INR or USD when the stars align.
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginTop: "-36px", marginBottom: "42px" }}>
          {(["INR", "USD"] as const).map((curr) => (
            <button
              key={curr}
              type="button"
              onClick={() => setCurrency(curr)}
              style={{
                padding: "7px 16px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                border: "1px solid rgba(184,134,11,0.35)",
                background: currency === curr ? "linear-gradient(135deg,#c8a030,#a07820)" : "#FFFFFF",
                color: currency === curr ? "#FFFFFF" : "#6B635B",
              }}
            >
              {curr === "INR" ? "₹ INR Billing" : "$ USD Billing"}
            </button>
          ))}
        </div>
        {statusMessage && <div className="status-banner">{statusMessage}</div>}

        <div className="value-strip">
          <div className="value-card">
            <div className="value-k">Why Premium</div>
            <div className="value-v">Unlimited AI chat + all engines for serious guidance.</div>
          </div>
          <div className="value-card">
            <div className="value-k">Clear Difference</div>
            <div className="value-v">Free is trial. Premium is full workflow: transits, radar, report, remedies.</div>
          </div>
          <div className="value-card">
            <div className="value-k">Activation</div>
            <div className="value-v">Instant unlock after payment verification, no waiting window.</div>
          </div>
        </div>

        {/* PLANS */}
        <div className="plans-grid">
          {PLANS.map((p) => (
            <div key={p.id} className={`plan ${p.highlight ? "highlight" : ""}`}>
              {p.highlight && <div className="popular-badge">Most Popular</div>}
              <div className="plan-tier">{p.name}</div>
              <div className="plan-price serif">{planDisplayPrices[p.id] || p.price}</div>
              <div className="plan-period">{p.period}</div>
              <div className="plan-divider" />
              <ul className="plan-features">
                {p.features.map((f, i) => (
                  <li key={i} className="plan-feature">
                    <span className="feat-dot">✦</span>
                    {f}
                  </li>
                ))}
              </ul>
              <button
                className={`plan-btn ${p.highlight ? "btn-gold" : p.id === "elite" ? "btn-purple" : "btn-outline"}`}
                onClick={() => handleUpgrade(p.id)}
                disabled={p.disabled || loading === p.id}
              >
                {loading === p.id ? "⟳ Processing..." : p.cta}
              </button>
            </div>
          ))}
        </div>
        <div className="mobile-cta">
          <button
            className="plan-btn btn-gold"
            onClick={() => handleUpgrade("premium")}
            disabled={loading === "premium"}
          >
            {loading === "premium" ? "⟳ Processing..." : "Upgrade to Premium"}
          </button>
        </div>

        {/* NON-EXPIRING AI CREDIT PACKS */}
        <section style={{ marginBottom: "48px" }}>
          <div style={{ textAlign: "center", marginBottom: "22px" }}>
            <div style={{ fontSize: "10px", letterSpacing: "2.5px", textTransform: "uppercase", color: "#B8860B", fontWeight: 700 }}>
              ✦ Pay-As-You-Go Add-Ons
            </div>
            <h2 className="serif" style={{ fontSize: "30px", color: "#1A1A1A", marginTop: "6px" }}>
              Non-Expiring AI Question Packs
            </h2>
          </div>
          <div className="plans-grid" style={{ marginBottom: "0" }}>
            {Object.values(AI_CREDIT_PACKS).map((pack) => (
              <div key={pack.id} className={`plan ${pack.id === "pack_30" ? "highlight" : ""}`}>
                <div className="plan-tier">{pack.badge}</div>
                <div className="plan-price serif" style={{ fontSize: "40px" }}>
                  {currency === "USD" ? pack.usdDisplay : pack.inrDisplay}
                </div>
                <div className="plan-period">{pack.credits} Questions · Never Expire</div>
                <div className="plan-divider" />
                <p style={{ fontSize: "13px", color: "#4A4238", lineHeight: 1.6, marginBottom: "22px" }}>
                  {pack.description}
                </p>
                <button
                  type="button"
                  className={`plan-btn ${pack.id === "pack_30" ? "btn-gold" : "btn-purple"}`}
                  onClick={() => handleUpgrade(pack.id)}
                  disabled={loading === pack.id}
                >
                  {loading === pack.id ? "⟳ Processing..." : `Buy ${pack.credits} Credits`}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* GUARANTEE */}
        <div className="guarantee">
          <div className="guarantee-icon">🛡️</div>
          <div className="guarantee-title serif">7-Day Money Back Guarantee</div>
          <div className="guarantee-text">
            Not satisfied? Get a full refund within 7 days — no questions asked.<br />
            We are confident you will love AstroLife Premium.
          </div>
        </div>

        {/* COMPARISON TABLE */}
        <div className="compare">
          <div className="compare-title serif">Feature Comparison</div>
          {[
            { feature:"Basic Kundli Chart",           free:true,  premium:true,  elite:true },
            { feature:"Health & Vitality (Medical)",  free:true,  premium:true,  elite:true },
            { feature:"AI Chat Questions",            free:"5/mo", premium:"∞",  elite:"∞" },
            { feature:"All Astrology Engines",        free:false, premium:true,  elite:true },
            { feature:"PDF Export (No Watermark)",    free:false, premium:true,  elite:true },
            { feature:"Transit Alerts",               free:false, premium:true,  elite:true },
            { feature:"Family Charts",                free:false, premium:"5",   elite:"∞" },
            { feature:"Advanced PDF Reports",         free:false, premium:true,  elite:true },
            { feature:"WhatsApp AI Astrologer",       free:false, premium:false, elite:true },
            { feature:"Business Muhurat AI",          free:false, premium:false, elite:true },
            { feature:"White-label Dashboard",        free:false, premium:false, elite:true },
          ].map((row, i) => (
            <div key={i} className={`compare-row ${i === 0 ? "compare-header" : ""}`}>
              <span className="compare-feature">{row.feature}</span>
              <span className="check-yes" style={{textAlign:"center"}}>
                {row.free === true ? "✦" : row.free === false ? <span className="check-no">—</span> : row.free}
              </span>
              <span className="check-yes" style={{textAlign:"center"}}>
                {row.premium === true ? "✦" : row.premium === false ? <span className="check-no">—</span> : row.premium}
              </span>
              <span className="check-yes" style={{textAlign:"center"}}>
                {row.elite === true ? "✦" : row.elite === false ? <span className="check-no">—</span> : row.elite}
              </span>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div className="faq">
          <div className="faq-title serif">Frequently Asked Questions</div>
          {[
            { q:"Can I cancel anytime?", a:"Yes! Cancel anytime from your account settings. No lock-in, no hidden fees. Your access continues until the end of the billing period." },
            { q:"Is my payment secure?", a:"Absolutely. We use Razorpay — India's most trusted payment gateway. All transactions are encrypted and PCI-DSS compliant." },
            { q:"What happens after I upgrade?", a:"Instant access! All premium features unlock immediately after payment. No waiting, no approval needed." },
            { q:"Do you offer student discounts?", a:"Yes! Students get 30% off on Premium plan. Contact us at support@astrolife.ai with your student ID." },
          ].map((f, i) => (
            <div key={i} className="faq-item">
              <div className="faq-q">✦ {f.q}</div>
              <div className="faq-a">{f.a}</div>
            </div>
          ))}
        </div>

      </div>
    </>
  );
}
