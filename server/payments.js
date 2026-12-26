import Stripe from "stripe";

function stripeClient() {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  return new Stripe(key, {
    timeout: 30000,
    maxNetworkRetries: 2,
  });
}

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function flutterwaveConfigured() {
  return Boolean(process.env.FLW_SECRET_KEY?.trim());
}

export async function createStripeCheckoutSession({ booking, quote, successUrl, cancelUrl }) {
  const stripe = stripeClient();
  if (!stripe) {
    throw new Error("Card payments are not configured. Add STRIPE_SECRET_KEY to the server environment.");
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    customer_email: booking.email,
    client_reference_id: booking.id,
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      bookingId: booking.id,
      apartmentId: booking.apartmentId || "",
      apartmentName: quote.apartmentName || "",
      checkIn: quote.checkIn || "",
      checkOut: quote.checkOut || "",
      guests: String(booking.guests || ""),
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(quote.totalUsd * 100),
          product_data: {
            name: `${quote.apartmentName} · ${quote.nights} night${quote.nights === 1 ? "" : "s"}`,
            description: `${quote.checkIn} to ${quote.checkOut}`,
          },
        },
      },
    ],
  });

  return session;
}

export async function retrieveStripeSession(sessionId) {
  const stripe = stripeClient();
  if (!stripe) throw new Error("Stripe is not configured");
  return stripe.checkout.sessions.retrieve(sessionId);
}

export function constructStripeEvent(rawBody, signature) {
  const stripe = stripeClient();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    throw new Error("Stripe webhook secret is not configured");
  }
  return stripe.webhooks.constructEvent(rawBody, signature, secret);
}

export function normalizeTzMsisdn(input) {
  const digits = String(input || "").replace(/\D/g, "");
  if (digits.startsWith("255") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `255${digits.slice(1)}`;
  if (digits.length === 9) return `255${digits}`;
  return null;
}

export function toLocalTzPhone(msisdn) {
  if (msisdn.startsWith("255") && msisdn.length === 12) return `0${msisdn.slice(3)}`;
  return msisdn;
}

export async function initiateFlutterwaveMobileMoney({ booking, quote, msisdn, network, clientIp }) {
  const secret = process.env.FLW_SECRET_KEY;
  if (!secret) {
    throw new Error("Mobile money is not configured. Add FLW_SECRET_KEY to the server environment.");
  }

  const body = {
    tx_ref: booking.id,
    amount: quote.totalTzs,
    currency: "TZS",
    network,
    email: booking.email,
    phone_number: toLocalTzPhone(msisdn),
    fullname: booking.guestName,
    client_ip: clientIp || "127.0.0.1",
    meta: {
      bookingId: booking.id,
      apartmentId: booking.apartmentId,
    },
  };

  const res = await fetch("https://api.flutterwave.com/v3/charges?type=mobile_money_tanzania", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status === "error") {
    const message = data.message || data.data?.processor_response || "Mobile money charge failed";
    throw new Error(message);
  }

  const auth = data.data?.meta?.authorization || data.meta?.authorization || {};
  return {
    flwRef: data.data?.flw_ref || data.data?.id,
    status: data.data?.status || "pending",
    redirectUrl: auth.redirect || data.data?.link,
    mode: auth.mode,
    message: data.message,
  };
}

export function verifyFlutterwaveWebhook(headers, rawBody) {
  const hash = process.env.FLW_SECRET_HASH;
  if (!hash) return true;
  const incoming = headers["verif-hash"] || headers["Verif-Hash"];
  return incoming === hash;
}
