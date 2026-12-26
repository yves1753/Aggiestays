import { FormEvent, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { APARTMENTS } from "@/data/apartments";
import { formatTzs, formatUsd, localISODate, quoteStay } from "@/data/pricing";
import {
  createCardCheckout,
  createCashBooking,
  createMobileCheckout,
  fetchPaymentsHealth,
  fetchQuote,
  type MobileNetwork,
  type PaymentMethod,
  type PaymentsHealth,
  type Quote,
} from "@/lib/api";
import { PaymentMethodSelector } from "@/components/PaymentMethodSelector";
import { ArrowLeft } from "lucide-react";

export default function CheckoutPage() {
  const { apartmentId: paramId } = useParams<{ apartmentId?: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [apartmentId, setApartmentId] = useState(paramId || params.get("apartment") || "");
  const [checkIn, setCheckIn] = useState(params.get("checkIn") || "");
  const [checkOut, setCheckOut] = useState(params.get("checkOut") || "");
  const [guests, setGuests] = useState(params.get("guests") || "2");
  const [guestName, setGuestName] = useState(params.get("name") || "");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState(params.get("phone") || "");
  const [method, setMethod] = useState<PaymentMethod>("card");
  const [mobileMoneyNumber, setMobileMoneyNumber] = useState("");
  const [mobileNetwork, setMobileNetwork] = useState<MobileNetwork>("VODACOM");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [health, setHealth] = useState<PaymentsHealth | null>(null);

  const apt = APARTMENTS.find((a) => a.id === apartmentId);
  const today = localISODate();
  const localQuote = useMemo(
    () => (apartmentId && checkIn && checkOut ? quoteStay(apartmentId, checkIn, checkOut) : null),
    [apartmentId, checkIn, checkOut],
  );

  useEffect(() => {
    if (paramId) setApartmentId(paramId);
  }, [paramId]);

  useEffect(() => {
    fetchPaymentsHealth()
      .then(setHealth)
      .catch(() => setHealth({ ok: false, stripe: false, mobileMoney: false, apartments: 0 }));
  }, []);

  useEffect(() => {
    if (!apartmentId || !checkIn || !checkOut) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    fetchQuote({ apartmentId, checkIn, checkOut })
      .then((data) => {
        if (!cancelled) {
          setQuote(data);
          setError("");
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setQuote(null);
          if (err.message.includes("Failed to fetch") || err.message.includes("Network")) {
            setError("");
          } else {
            setError(err.message);
          }
        }
      });
    return () => {
      cancelled = true;
    };
  }, [apartmentId, checkIn, checkOut]);

  const totals = quote || (localQuote && apt
    ? {
        apartmentId,
        apartmentName: apt.name,
        checkIn,
        checkOut,
        ...localQuote,
      }
    : null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!apartmentId || !totals) {
      setError("Choose an apartment and valid dates.");
      return;
    }
    if (health?.ok === false) {
      setError("The payments server is not running. Start it with npm run dev.");
      return;
    }
    if (method === "card" && health && !health.stripe) {
      setError("Card payments need STRIPE_SECRET_KEY in .env.");
      return;
    }
    if (method === "mobile_money" && health && !health.mobileMoney) {
      setError("Mobile money needs FLW_SECRET_KEY in .env.");
      return;
    }
    setSubmitting(true);
    const payload = {
      apartmentId,
      checkIn,
      checkOut,
      guests: Number(guests),
      guestName,
      email,
      phone,
    };
    try {
      if (method === "card") {
        const result = await createCardCheckout(payload);
        window.location.href = result.url;
        return;
      }
      if (method === "mobile_money") {
        const result = await createMobileCheckout({
          ...payload,
          mobileMoneyNumber,
          mobileNetwork,
        });
        if (result.redirectUrl) {
          window.location.href = result.redirectUrl;
          return;
        }
        navigate(`/booking/${result.bookingId}`);
        return;
      }
      const result = await createCashBooking(payload);
      navigate(`/booking/${result.bookingId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Checkout — Aggiestays</title>
      </Helmet>
      <section className="container-luxe py-10 md:py-14">
        <Link to={apt ? `/apartments/${apt.id}` : "/apartments"} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-gold transition mb-6">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
        <div className="max-w-3xl">
          <span className="text-gold text-xs font-semibold tracking-[0.2em] uppercase">Secure checkout</span>
          <h1 className="font-display text-4xl md:text-5xl font-bold mt-3">Confirm and pay</h1>
          <p className="text-muted-foreground mt-3 max-w-xl">
            Pay with Visa or Mastercard in USD, Tanzania mobile money in TZS, or request a cash booking for confirmation before your stay.
          </p>
        </div>

        {health?.ok === false && (
          <div className="mt-6 max-w-3xl rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
            The payments server is not running. Keep <code>npm run dev</code> open, then refresh this page.
          </div>
        )}

        {health?.ok && (!health.stripe || !health.mobileMoney) && (
          <div className="mt-6 max-w-3xl rounded-2xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm leading-relaxed">
            <p className="font-semibold">Card or mobile money keys are not loaded on this server yet.</p>
            <ul className="mt-2 list-disc pl-5 space-y-1 text-muted-foreground">
              {!health.stripe && <li>Add <code>STRIPE_SECRET_KEY</code> locally in <code>.env</code>, or in Netlify → Site settings → Environment variables.</li>}
              {!health.mobileMoney && <li>Add <code>FLW_SECRET_KEY</code> the same way, then restart or redeploy.</li>}
            </ul>
            <p className="mt-2 text-muted-foreground">Cash bookings still work.</p>
          </div>
        )}

        {params.get("cancelled") === "1" && (
          <div className="mt-6 max-w-3xl rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
            Card payment was cancelled. You can choose another method or try again.
          </div>
        )}

        <form onSubmit={submit} className="mt-10 grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-soft space-y-5">
              <h2 className="font-display text-xl font-bold">Stay details</h2>
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">Apartment</span>
                <select
                  required
                  value={apartmentId}
                  onChange={(e) => setApartmentId(e.target.value)}
                  className="w-full bg-transparent border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-gold"
                >
                  <option value="">Select an apartment</option>
                  {APARTMENTS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {item.location}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Check-in">
                  <input required type="date" min={today} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="input" />
                </Field>
                <Field label="Check-out">
                  <input required type="date" min={checkIn || today} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="input" />
                </Field>
              </div>
              <Field label="Guests">
                <select value={guests} onChange={(e) => setGuests(e.target.value)} className="input">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "guest" : "guests"}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-soft space-y-5">
              <h2 className="font-display text-xl font-bold">Guest</h2>
              <Field label="Full name">
                <input required value={guestName} onChange={(e) => setGuestName(e.target.value)} className="input" />
              </Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Email">
                  <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
                </Field>
                <Field label="Phone">
                  <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="input" />
                </Field>
              </div>
            </div>

            <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-soft space-y-5">
              <h2 className="font-display text-xl font-bold">Payment</h2>
              {totals ? (
                <PaymentMethodSelector
                  value={method}
                  onChange={setMethod}
                  totalUsd={totals.totalUsd}
                  totalTzs={totals.totalTzs}
                  mobileMoneyNumber={mobileMoneyNumber}
                  onMobileMoneyNumber={setMobileMoneyNumber}
                  mobileNetwork={mobileNetwork}
                  onMobileNetwork={setMobileNetwork}
                  stripeReady={health?.ok !== false && health?.stripe !== false}
                  mobileReady={health?.ok !== false && health?.mobileMoney !== false}
                />
              ) : (
                <p className="text-sm text-muted-foreground">Add dates to see payment options.</p>
              )}
            </div>
          </div>

          <aside className="lg:col-span-2">
            <div className="lg:sticky lg:top-24 bg-card border border-border/60 rounded-2xl p-6 shadow-luxe">
              {apt?.photos?.[0] && (
                <img src={apt.photos[0]} alt={apt.name} className="w-full h-36 object-cover rounded-xl mb-4" />
              )}
              <div className="font-display text-xl font-bold">{apt?.name || "Your stay"}</div>
              <p className="text-sm text-muted-foreground mt-1">{apt?.location}</p>
              {totals ? (
                <dl className="mt-5 space-y-2 text-sm">
                  <Row label={`${formatUsd(totals.nightlyUsd)} × ${totals.nights} night${totals.nights === 1 ? "" : "s"}`} value={formatUsd(totals.totalUsd)} />
                  <Row label="Mobile money total" value={formatTzs(totals.totalTzs)} />
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground mt-4">Select dates to see the total.</p>
              )}
              {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
              <button
                type="submit"
                disabled={submitting || !totals}
                className="mt-6 w-full bg-gold text-gold-foreground py-3 rounded-full font-semibold hover:opacity-90 transition disabled:opacity-50"
              >
                {submitting ? "Processing…" : ctaLabel(method)}
              </button>
              <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
                Card charges are processed by Stripe in USD. Mobile money is charged in Tanzanian shillings. Cash bookings are confirmed by Aggiestays before your stay.
              </p>
            </div>
          </aside>
        </form>
      </section>
      <style>{`.input { width:100%; background:transparent; border:1px solid var(--color-border); border-radius:0.75rem; padding:0.65rem 0.85rem; font-size:0.9rem; }
      .input:focus { outline:none; border-color: var(--color-gold); }`}</style>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

function ctaLabel(method: PaymentMethod) {
  if (method === "card") return "Pay with card";
  if (method === "mobile_money") return "Pay with mobile money";
  return "Request cash booking";
}
