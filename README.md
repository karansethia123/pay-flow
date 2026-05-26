# Stripe Subscription Checkout

A Next.js (App Router) demo of a single-screen Stripe subscription checkout. Users enter their email and phone, the app deduplicates against Stripe customers, and a subscription is created and confirmed in one click using Stripe's deferred-intent flow.

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript 5
- Tailwind CSS v4 + shadcn/ui (style: `radix-nova`)
- Stripe Node SDK 22 (server) + `@stripe/react-stripe-js` (client)
- pnpm

## Environment variables

| Name | Purpose |
|---|---|
| `STRIPE_SECRET_KEY` | Server-side Stripe key (`sk_test_…`/`sk_live_…`). Used by every API route via `src/lib/stripe.ts`. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for `stripe.webhooks.constructEvent` in `/api/webhooks` (`whsec_…`). |
| `STRIPE_PRICE_ID` | The Price the subscription is created against (`price_…`). Read by `/payment` server component. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Browser key passed to `loadStripe` (`pk_test_…`/`pk_live_…`). |
| `NEXT_PUBLIC_APP_URL` | Base URL used in `confirmPayment.return_url` (e.g. `http://localhost:3000`). |

```bash
# .env.local
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID=price_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Run

```bash
pnpm install
pnpm dev          # http://localhost:3000/payment
pnpm build && pnpm start
```

For local webhook testing:

```bash
stripe listen --forward-to localhost:3000/api/webhooks
```

## High-level payment flow

```
                     ┌─────────────────────────────┐
                     │ /payment (server component) │
                     │ retrieves Price → amount,   │
                     │ currency                    │
                     └──────────────┬──────────────┘
                                    ▼
                          ┌──────────────────┐
                          │  PaymentShell    │
                          │  (client)        │
                          └─┬───────────┬────┘
              email/phone   │           │  amount/currency
              blur          ▼           ▼
       ┌──────────────────────┐   ┌─────────────────────────┐
       │ /api/check-user      │   │ <Elements mode=         │
       │  (Stripe customers)  │   │   'subscription'        │
       │ /lib/org-check       │   │   paymentMethodTypes=   │
       │  (stub, future API)  │   │   ['card']>             │
       └──────────┬───────────┘   │  <PaymentElement/>      │
                  │ exists?       └────────────┬────────────┘
                  ▼                            │ submit
        ┌────────────────────┐                 ▼
        │ OrgExistsDialog    │      ┌────────────────────────┐
        │ (informational)    │      │ elements.submit()      │
        └────────────────────┘      │ POST /api/upsert-      │
                                    │   customer (if new)    │
                                    │ POST /api/create-      │
                                    │   subscription         │
                                    │   → clientSecret       │
                                    │ stripe.confirmPayment( │
                                    │   { elements,          │
                                    │     clientSecret })    │
                                    └──────────┬─────────────┘
                                               ▼
                                    ┌────────────────────────┐
                                    │ /api/webhooks          │
                                    │ invoice.payment_       │
                                    │ succeeded → activate   │
                                    └────────────────────────┘
```

## Step-by-step

### 1. Page load — `src/app/payment/page.tsx`

A server component retrieves the Stripe Price up-front and passes `priceId`, `amount` (smallest currency unit), and `currency` into `PaymentShell`. Doing this server-side keeps the secret key off the browser and gives `<Elements>` what it needs to mount in deferred mode.

### 2. Mount `<Elements>` in deferred mode — `src/components/PaymentShell.tsx`

`<Elements>` mounts immediately with `{ mode: 'subscription', amount, currency, paymentMethodTypes: ['card'] }`. **No `clientSecret` is needed at mount time.** This is what enables the single-screen layout: the user sees the email, phone, and PaymentElement together from the start.

`paymentMethodTypes: ['card']` limits checkout to cards. Apple Pay / Google Pay ride on top of `card` and are surfaced automatically by PaymentElement when the browser supports them and the domain is verified in the Stripe dashboard.

### 3. On blur — dual lookup

When the user blurs out of an input (with both fields filled), `PaymentShell.handleBlur` fires two independent checks in parallel:

- **`useUserCheck` → `POST /api/check-user`**: searches Stripe customers by email and narrows by phone. If a match is found, its `customerId` is reused at submit time so we don't create duplicate Stripe customers.
- **`useOrgCheck` → `checkOrganization` (stub in `src/lib/org-check.ts`)**: returns `{ exists: true }` for the test creds (`karan@gm.com` / `9999499802`). When true, `OrgExistsDialog` opens with "Continue anyway" / "Cancel". This is purely informational — it does not modify Stripe state. Acknowledgements are remembered per email+phone combo so the same combo won't re-prompt; changing either field to a new conflicting value re-opens the dialog. To wire this up to a real backend, replace the body of `checkOrganization` with a `fetch` call.

### 4. Submit — `src/components/StripePaymentForm.tsx`

```ts
1. elements.submit()                              // validate card fields
2. prepareSubscription({ email, phone, existingCustomerId })
     ├─ POST /api/upsert-customer  (only if no existingCustomerId)
     └─ POST /api/create-subscription            // returns clientSecret
3. stripe.confirmPayment({ elements, clientSecret, confirmParams: {…} })
```

`existingCustomerId` comes from `useUserCheck`, so a returning user skips the upsert. Stripe's own `email` and `phone` fields are suppressed (`fields.billingDetails.{email,phone}: 'never'`); we inject our values via `confirmParams.payment_method_data.billing_details`.

Side benefit of deferred-intent: subscriptions are only created when the user actually clicks Subscribe, not on every page visit. No orphaned incomplete subscriptions.

### 5. Backend — `src/app/api/create-subscription/route.ts`

```ts
const subscription = await stripe.subscriptions.create({
  customer: customerId,
  items: [{ price: priceId }],
  payment_behavior: 'default_incomplete',
  payment_settings: {
    payment_method_types: ['card'],
    save_default_payment_method: 'on_subscription',
  },
  expand: ['latest_invoice.confirmation_secret'],
})

const clientSecret =
  (subscription.latest_invoice as ExpandedInvoice)
    ?.confirmation_secret?.client_secret
```

On Stripe API 2025-04-30+, the Invoice no longer exposes `payment_intent` directly. The PaymentIntent client secret lives at `invoice.confirmation_secret.client_secret` (we expand that path). The handler only declares the field locally because not every published `Stripe.Invoice` typedef includes it yet.

### 6. Webhook — `src/app/api/webhooks/route.ts`

`/api/webhooks` verifies signatures with `STRIPE_WEBHOOK_SECRET` (using the raw body from `req.text()` — App Router doesn't auto-parse, no `bodyParser: false` config needed). Two events are handled today:

- `invoice.payment_succeeded` — pull `subscriptionId` from `invoice.parent.subscription_details.subscription` (the new shape on API 2025-04-30+) and activate. There is currently a `TODO` here for DB persistence.
- `customer.subscription.deleted` — log cancellation.

## Files

```
src/
  app/
    payment/page.tsx                  # Server component, fetches Price
    api/
      check-user/route.ts             # Lookup Stripe customer by email + phone
      upsert-customer/route.ts        # Create or update Stripe customer
      create-subscription/route.ts    # Create incomplete sub, return clientSecret
      webhooks/route.ts               # Verify + handle Stripe events
  components/
    PaymentShell.tsx                  # Orchestrator: state + <Elements>
    ContactFields.tsx                 # Email + phone inputs
    StripePaymentForm.tsx             # PaymentElement + submit + confirmPayment
    SubmitButton.tsx
    UserStatusBanner.tsx              # Status banner driven by useUserCheck
    OrgExistsDialog.tsx               # "Org already exists" confirmation
    ui/                               # shadcn primitives
  hooks/
    useUserCheck.ts                   # Stripe customer dedup, abort-aware
    useSubscription.ts                # upsert + create-subscription wrapper
    useOrgCheck.ts                    # Org-membership conflict + dialog state
  lib/
    stripe.ts                         # Server Stripe SDK singleton
    stripe-client.ts                  # loadStripe(...) for the browser
    org-check.ts                      # Stub for org membership lookup
    utils.ts                          # cn() helper
```

## Things worth knowing

- **Server vs client boundary.** `src/lib/stripe.ts` is server-only and must never be imported from a client component. `src/lib/stripe-client.ts` is the only Stripe import allowed in browser code.
- **Apple Pay verification.** For Apple Pay to render in production, register your domain under Stripe Dashboard → Settings → Payment methods → Apple Pay. In test mode it shows up on Safari with a card stored in Wallet.
- **Org check is a stub.** Swap `src/lib/org-check.ts` to call your real endpoint when ready; the hook and dialog won't need changes.
- **No DB.** Stripe is the source of truth for customers in this demo. The webhook handler has a `TODO` where you'd persist subscription state.
