# Enable card and mobile money

Cash bookings work with no extra setup. Visa/Mastercard and Tanzania mobile money need keys from Stripe and Flutterwave.

## 1. Stripe — Visa / Mastercard (USD)

1. Create an account at [https://dashboard.stripe.com/register](https://dashboard.stripe.com/register).
2. Stay in **Test mode** until you are ready to take real money.
3. Open **Developers → API keys**.
4. Copy the **Secret key** (`sk_test_...`).
5. Put it in `.env`:

```
STRIPE_SECRET_KEY=sk_test_your_key_here
```

Optional but recommended for production:

- **Developers → Webhooks → Add endpoint**
- URL: `https://your-domain/api/webhooks/stripe`
- Event: `checkout.session.completed`
- Copy the signing secret into `STRIPE_WEBHOOK_SECRET`

Test card: `4242 4242 4242 4242`, any future expiry, any CVC.

## 2. Flutterwave — mobile money (TZS)

1. Create an account at [https://dashboard.flutterwave.com/signup](https://dashboard.flutterwave.com/signup).
2. Open **Settings → API**.
3. Copy the **Secret key** (`FLWSECK_TEST-...` in sandbox).
4. Put it in `.env`:

```
FLW_SECRET_KEY=FLWSECK_TEST-your_key_here
```

Optional webhook:

- URL: `https://your-domain/api/webhooks/flutterwave`
- Copy the secret hash into `FLW_SECRET_HASH`

Tanzania networks used at checkout: Vodacom M-Pesa, Tigo Pesa, Airtel Money.

## 3. Restart

Save `.env`, then stop and start:

```
npm run dev
```

Do not commit real keys. `.env` is gitignored.

## 4. Live site (Netlify)

The website is static. Payments run as a Netlify Function.

1. Open **Netlify → Site configuration → Environment variables**.
2. Add:

```
STRIPE_SECRET_KEY=sk_test_...
FLW_SECRET_KEY=FLWSECK_TEST-...
ADMIN_KEY=change-me
CLIENT_URL=https://your-site.netlify.app
```

3. Trigger a new deploy after saving variables.

Until those variables exist on Netlify, checkout will warn that card/mobile money is not live. Local `npm run dev` already reads keys from `.env`.
