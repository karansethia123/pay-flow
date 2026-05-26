# Product

A Next.js demo app implementing a Stripe subscription checkout flow.

## Core flow

1. User enters email + phone in a payment form.
2. On blur, the app calls `/api/check-user` to look up an existing Stripe customer (matched by email, narrowed by phone).
3. If a customer exists, their `customerId` is reused. Otherwise a new customer is created via `/api/upsert-customer` at submit time.
4. `/api/create-subscription` creates a Stripe subscription with `payment_behavior: 'default_incomplete'`, returning a PaymentIntent `client_secret`.
5. The Stripe `PaymentElement` confirms payment client-side using that secret. Custom email/phone billing details are injected (Stripe's own email/phone fields are suppressed).
6. `/api/webhooks` receives Stripe events (`invoice.payment_succeeded`, `customer.subscription.deleted`) for activation/cancellation side effects.

## Key product traits

- Single-page subscription checkout (no auth, no DB) — Stripe is the source of truth for customers.
- Uses Stripe API version with `parent.subscription_details.subscription` shape on invoices.
- Optimized to avoid duplicate customer creation via lookup + upsert.
