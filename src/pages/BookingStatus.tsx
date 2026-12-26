import { useEffect, useState } from "react";
import { Seo } from "@/components/Seo";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { fetchBooking, syncStripeBooking, type Booking } from "@/lib/api";
import { formatTzs, formatUsd } from "@/data/pricing";
import { Check, Clock, X } from "lucide-react";

export default function BookingStatusPage() {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");

  const sessionId = params.get("session_id");

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    async function load() {
      try {
        const data = sessionId ? await syncStripeBooking(id!, sessionId) : await fetchBooking(id!);
        if (!cancelled) setBooking(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load booking");
      }
    }

    load();
    const timer = window.setInterval(async () => {
      try {
        const data = await fetchBooking(id!);
        if (!cancelled) setBooking(data);
      } catch {
        /* keep last known state */
      }
    }, 4000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [id, sessionId]);

  return (
    <>
      <Seo title="Booking — Aggiestays" description="Your Aggiestays booking status." path="/booking" noindex />
      <section className="container-luxe py-16 max-w-2xl">
        {!booking && !error && <p className="text-muted-foreground">Loading your booking…</p>}
        {error && (
          <div>
            <h1 className="font-display text-3xl font-bold">Booking not found</h1>
            <p className="text-muted-foreground mt-3">{error}</p>
            <Link to="/apartments" className="inline-block mt-6 text-gold font-semibold">
              Browse apartments
            </Link>
          </div>
        )}
        {booking && <StatusCard booking={booking} />}
      </section>
    </>
  );
}

function StatusCard({ booking }: { booking: Booking }) {
  const copy = statusCopy(booking);
  const Icon = copy.icon;
  return (
    <div className="bg-card border border-border/60 rounded-2xl p-8 shadow-luxe">
      <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${copy.pill}`}>
        <Icon className="w-4 h-4" />
        {copy.label}
      </div>
      <h1 className="font-display text-3xl md:text-4xl font-bold mt-4">{copy.title}</h1>
      <p className="text-muted-foreground mt-3 leading-relaxed">{copy.body}</p>

      <dl className="mt-8 space-y-2 text-sm">
        <Row label="Reference" value={booking.id.slice(0, 8).toUpperCase()} />
        <Row label="Apartment" value={booking.apartmentName} />
        <Row label="Dates" value={`${booking.checkIn} → ${booking.checkOut}`} />
        <Row label="Guests" value={String(booking.guests)} />
        <Row label="Payment" value={paymentLabel(booking)} />
        {booking.paymentMethod === "card" && <Row label="Amount" value={formatUsd(booking.amountUsd)} />}
        {booking.paymentMethod === "mobile_money" && <Row label="Amount" value={formatTzs(booking.amountTzs)} />}
        {booking.paymentMethod === "cash" && (
          <Row label="Due at check-in" value={`${formatUsd(booking.amountUsd)} or ${formatTzs(booking.amountTzs)}`} />
        )}
      </dl>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/apartments" className="inline-flex items-center justify-center px-5 py-2.5 rounded-full border border-border text-sm font-semibold hover:border-gold hover:text-gold transition">
          Browse apartments
        </Link>
        <a
          href="https://wa.me/255754255552"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-gold text-gold-foreground text-sm font-semibold hover:opacity-90 transition"
        >
          Message us on WhatsApp
        </a>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/50 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium text-right">{value}</dd>
    </div>
  );
}

function paymentLabel(booking: Booking) {
  if (booking.paymentMethod === "card") return "Visa / Mastercard (USD)";
  if (booking.paymentMethod === "mobile_money") {
    return `Mobile money${booking.mobileNetwork ? ` · ${booking.mobileNetwork}` : ""}`;
  }
  return "Cash at property";
}

function statusCopy(booking: Booking) {
  if (booking.status === "confirmed") {
    return {
      icon: Check,
      pill: "bg-gold/15 text-gold",
      label: "Confirmed",
      title: "Your stay is booked",
      body: "Payment is complete and your apartment is reserved. We'll be in touch before check-in.",
    };
  }
  if (booking.status === "pending_confirmation") {
    return {
      icon: Clock,
      pill: "bg-primary/10 text-primary",
      label: "Awaiting confirmation",
      title: "Cash booking received",
      body: "Aggiestays will confirm this booking before your stay. Pay in cash at check-in after you receive confirmation. Do not travel until the status is confirmed.",
    };
  }
  if (booking.status === "pending_payment") {
    return {
      icon: Clock,
      pill: "bg-primary/10 text-primary",
      label: "Payment pending",
      title: "Approve the payment on your phone",
      body: "Complete the mobile money prompt on the number you entered. This page updates when the payment succeeds.",
    };
  }
  if (booking.status === "cancelled") {
    return {
      icon: X,
      pill: "bg-muted text-muted-foreground",
      label: "Cancelled",
      title: "This booking was cancelled",
      body: "If you still want this apartment, start a new checkout.",
    };
  }
  return {
    icon: X,
    pill: "bg-destructive/10 text-destructive",
    label: "Payment failed",
    title: "We could not complete payment",
    body: "No charge was kept. You can return to checkout and try another method.",
  };
}
