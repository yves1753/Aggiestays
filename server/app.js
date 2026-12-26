import "./load-env.js";
import express from "express";
import cors from "cors";
import { APARTMENTS, buildQuote } from "./catalog.js";
import { createBooking, getBooking, listBookings, updateBooking } from "./store.js";
import {
  constructStripeEvent,
  createStripeCheckoutSession,
  flutterwaveConfigured,
  initiateFlutterwaveMobileMoney,
  normalizeTzMsisdn,
  retrieveStripeSession,
  stripeConfigured,
  verifyFlutterwaveWebhook,
} from "./payments.js";

export function publicSiteUrl() {
  const raw = process.env.CLIENT_URL || process.env.URL || "http://localhost:8080";
  return String(raw).replace(/\/$/, "");
}

export function createApp() {
  const app = express();
  const ADMIN_KEY = process.env.ADMIN_KEY || "aggiestays-admin";

  app.use(cors({ origin: true }));

  app.post("/api/webhooks/stripe", express.raw({ type: "application/json" }), async (req, res) => {
    try {
      const event = constructStripeEvent(req.body, req.headers["stripe-signature"]);
      if (event.type === "checkout.session.completed") {
        const session = event.data.object;
        const bookingId = session.metadata?.bookingId || session.client_reference_id;
        if (bookingId) {
          updateBooking(bookingId, {
            status: session.payment_status === "paid" ? "confirmed" : "pending_payment",
            stripeSessionId: session.id,
            stripePaymentIntentId: session.payment_intent,
            paidAt: new Date().toISOString(),
          });
        }
      }
      if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
        const session = event.data.object;
        const bookingId = session.metadata?.bookingId;
        if (bookingId) updateBooking(bookingId, { status: "failed" });
      }
      res.json({ received: true });
    } catch (err) {
      console.error("Stripe webhook error:", err.message);
      res.status(400).json({ error: err.message });
    }
  });

  app.post("/api/webhooks/flutterwave", express.json({ type: "*/*" }), (req, res) => {
    try {
      if (!verifyFlutterwaveWebhook(req.headers, req.body)) {
        return res.status(401).json({ error: "Invalid Flutterwave signature" });
      }
      const payload = req.body?.data || req.body;
      const txRef = payload?.tx_ref;
      const status = String(payload?.status || "").toLowerCase();
      if (txRef) {
        if (status === "successful" || status === "success") {
          updateBooking(txRef, {
            status: "confirmed",
            mobileFlwRef: payload.flw_ref,
            paidAt: new Date().toISOString(),
          });
        } else if (status === "failed" || status === "cancelled") {
          updateBooking(txRef, { status: "failed" });
        }
      }
      res.json({ received: true });
    } catch (err) {
      console.error("Flutterwave webhook error:", err.message);
      res.status(400).json({ error: err.message });
    }
  });

  app.use(express.json());

  function publicBooking(booking) {
    if (!booking) return null;
    return {
      id: booking.id,
      apartmentId: booking.apartmentId,
      apartmentName: booking.apartmentName,
      location: booking.location,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      guests: booking.guests,
      nights: booking.nights,
      guestName: booking.guestName,
      email: booking.email,
      phone: booking.phone,
      paymentMethod: booking.paymentMethod,
      currency: booking.currency,
      amountUsd: booking.amountUsd,
      amountTzs: booking.amountTzs,
      status: booking.status,
      mobileMoneyNumber: booking.mobileMoneyNumber,
      mobileNetwork: booking.mobileNetwork,
      createdAt: booking.createdAt,
      confirmedAt: booking.confirmedAt,
    };
  }

  function parseStay(body) {
    const apartmentId = String(body.apartmentId || "").trim();
    const checkIn = String(body.checkIn || "").trim();
    const checkOut = String(body.checkOut || "").trim();
    const guests = Number(body.guests || 1);
    const guestName = String(body.guestName || "").trim();
    const email = String(body.email || "").trim();
    const phone = String(body.phone || "").trim();
    const { quote, error } = buildQuote({ apartmentId, checkIn, checkOut });
    if (error) return { error };
    if (!guestName || !email || !phone) {
      return { error: "Name, email, and phone are required" };
    }
    if (!Number.isFinite(guests) || guests < 1 || guests > 16) {
      return { error: "Guest count is invalid" };
    }
    return { quote, guests, guestName, email, phone };
  }

  function requireAdmin(req, res, next) {
    const key = req.headers["x-admin-key"];
    if (!key || key !== ADMIN_KEY) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    next();
  }

  app.post("/api/quote", (req, res) => {
    const { quote, error } = buildQuote(req.body || {});
    if (error) return res.status(400).json({ error });
    res.json(quote);
  });

  app.post("/api/bookings/card", async (req, res) => {
    try {
      if (!stripeConfigured()) {
        return res.status(503).json({
          error:
            "Visa/Mastercard is not live yet. Add STRIPE_SECRET_KEY in Netlify Site settings → Environment variables (or local .env), then redeploy.",
        });
      }
      const parsed = parseStay(req.body);
      if (parsed.error) return res.status(400).json({ error: parsed.error });
      const { quote, guests, guestName, email, phone } = parsed;
      const site = publicSiteUrl();

      const booking = createBooking({
        apartmentId: quote.apartmentId,
        apartmentName: quote.apartmentName,
        location: quote.location,
        checkIn: quote.checkIn,
        checkOut: quote.checkOut,
        guests,
        nights: quote.nights,
        guestName,
        email,
        phone,
        paymentMethod: "card",
        currency: "USD",
        amountUsd: quote.totalUsd,
        amountTzs: quote.totalTzs,
        status: "pending_payment",
      });

      const session = await createStripeCheckoutSession({
        booking,
        quote,
        successUrl: `${site}/booking/${booking.id}?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${site}/checkout/${quote.apartmentId}?checkIn=${quote.checkIn}&checkOut=${quote.checkOut}&guests=${guests}&cancelled=1`,
      });

      updateBooking(booking.id, { stripeSessionId: session.id });
      res.json({ bookingId: booking.id, url: session.url });
    } catch (err) {
      console.error("Card checkout error:", err);
      const detail = err.detail?.message || err.raw?.detail?.message;
      res.status(500).json({
        error: detail
          ? `${err.message || "Could not start card checkout"} (${detail})`
          : err.message || "Could not start card checkout",
      });
    }
  });

  app.post("/api/bookings/mobile", async (req, res) => {
    try {
      if (!flutterwaveConfigured()) {
        return res.status(503).json({
          error:
            "Mobile money is not live yet. Add FLW_SECRET_KEY in Netlify Site settings → Environment variables (or local .env), then redeploy.",
        });
      }
      const parsed = parseStay(req.body);
      if (parsed.error) return res.status(400).json({ error: parsed.error });
      const network = String(req.body.mobileNetwork || "").toUpperCase();
      if (!["VODACOM", "TIGO", "AIRTEL"].includes(network)) {
        return res.status(400).json({ error: "Choose Vodacom, Tigo, or Airtel" });
      }
      const msisdn = normalizeTzMsisdn(req.body.mobileMoneyNumber);
      if (!msisdn) {
        return res.status(400).json({ error: "Enter a valid Tanzania mobile number" });
      }

      const { quote, guests, guestName, email, phone } = parsed;
      const booking = createBooking({
        apartmentId: quote.apartmentId,
        apartmentName: quote.apartmentName,
        location: quote.location,
        checkIn: quote.checkIn,
        checkOut: quote.checkOut,
        guests,
        nights: quote.nights,
        guestName,
        email,
        phone,
        paymentMethod: "mobile_money",
        currency: "TZS",
        amountUsd: quote.totalUsd,
        amountTzs: quote.totalTzs,
        status: "pending_payment",
        mobileMoneyNumber: msisdn,
        mobileNetwork: network,
        mobileTxRef: null,
      });

      const charge = await initiateFlutterwaveMobileMoney({
        booking,
        quote,
        msisdn,
        network,
        clientIp: req.ip,
      });

      updateBooking(booking.id, {
        mobileTxRef: booking.id,
        mobileFlwRef: charge.flwRef,
      });

      res.json({
        bookingId: booking.id,
        status: "pending_payment",
        redirectUrl: charge.redirectUrl,
        message: charge.message || "Approve the payment on your phone.",
      });
    } catch (err) {
      console.error("Mobile money error:", err);
      res.status(500).json({ error: err.message || "Could not start mobile money payment" });
    }
  });

  app.post("/api/bookings/cash", (req, res) => {
    const parsed = parseStay(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    const { quote, guests, guestName, email, phone } = parsed;

    const booking = createBooking({
      apartmentId: quote.apartmentId,
      apartmentName: quote.apartmentName,
      location: quote.location,
      checkIn: quote.checkIn,
      checkOut: quote.checkOut,
      guests,
      nights: quote.nights,
      guestName,
      email,
      phone,
      paymentMethod: "cash",
      currency: null,
      amountUsd: quote.totalUsd,
      amountTzs: quote.totalTzs,
      status: "pending_confirmation",
    });

    res.json({ bookingId: booking.id, status: booking.status });
  });

  app.get("/api/bookings/:id", (req, res) => {
    const booking = getBooking(req.params.id);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    res.json(publicBooking(booking));
  });

  app.post("/api/bookings/:id/sync-stripe", async (req, res) => {
    try {
      const booking = getBooking(req.params.id);
      const sessionId = String(req.body.sessionId || booking?.stripeSessionId || "").trim();
      if (!sessionId) return res.status(400).json({ error: "Missing Stripe session" });
      const session = await retrieveStripeSession(sessionId);
      if (session.payment_status === "paid") {
        if (booking) {
          const updated = updateBooking(booking.id, {
            status: "confirmed",
            stripeSessionId: session.id,
            paidAt: new Date().toISOString(),
          });
          return res.json(publicBooking(updated));
        }
        const created = createBooking({
          id: req.params.id,
          apartmentName: session.metadata?.apartmentName || "Apartment",
          checkIn: session.metadata?.checkIn || "",
          checkOut: session.metadata?.checkOut || "",
          guests: Number(session.metadata?.guests || 1),
          guestName: session.customer_details?.name || "",
          email: session.customer_details?.email || session.customer_email || "",
          paymentMethod: "card",
          currency: "USD",
          amountUsd: (session.amount_total || 0) / 100,
          status: "confirmed",
          stripeSessionId: session.id,
          paidAt: new Date().toISOString(),
        });
        return res.json(publicBooking(created));
      }
      if (!booking) return res.status(404).json({ error: "Booking not found" });
      res.json(publicBooking(booking));
    } catch (err) {
      res.status(500).json({ error: err.message || "Could not sync Stripe payment" });
    }
  });

  app.get("/api/admin/bookings", requireAdmin, (_req, res) => {
    res.json({ bookings: listBookings().map(publicBooking) });
  });

  app.patch("/api/admin/bookings/:id/confirm", requireAdmin, (req, res) => {
    const booking = getBooking(req.params.id);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    const updated = updateBooking(booking.id, {
      status: "confirmed",
      confirmedAt: new Date().toISOString(),
    });
    res.json(publicBooking(updated));
  });

  app.patch("/api/admin/bookings/:id/cancel", requireAdmin, (req, res) => {
    const booking = getBooking(req.params.id);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    const updated = updateBooking(booking.id, { status: "cancelled" });
    res.json(publicBooking(updated));
  });

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      stripe: stripeConfigured(),
      mobileMoney: flutterwaveConfigured(),
      apartments: Object.keys(APARTMENTS).length,
    });
  });

  return app;
}
