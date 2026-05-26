// app/api/create-subscription/route.ts
import type Stripe from 'stripe'
import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'

/**
 * Creates an incomplete subscription and returns the PaymentIntent client_secret
 * needed to confirm payment on the client.
 *
 * - `payment_method_types: ['card']` restricts payment to cards. Apple Pay /
 *   Google Pay ride on top of the card type and are surfaced automatically by
 *   PaymentElement when the browser + Stripe dashboard support them.
 * - On Stripe API 2025-04-30+, the client secret lives at
 *   `invoice.confirmation_secret.client_secret` (not `invoice.payment_intent`).
 */
export async function POST(req: NextRequest) {
  const { customerId, priceId } = await req.json()

  if (!customerId || !priceId) {
    return NextResponse.json(
      { error: 'customerId and priceId required' },
      { status: 400 }
    )
  }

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

  // `confirmation_secret` is exposed at runtime on the expanded invoice but is
  // not yet present on every published Stripe.Invoice type version. Narrow it
  // with a precise local type instead of `any`.
  const invoice = subscription.latest_invoice as
    | (Stripe.Invoice & {
        confirmation_secret?: { client_secret: string | null; type: string } | null
      })
    | null

  const clientSecret = invoice?.confirmation_secret?.client_secret

  if (!clientSecret) {
    return NextResponse.json(
      { error: 'Stripe did not return a client_secret for this subscription' },
      { status: 500 }
    )
  }

  return NextResponse.json({
    subscriptionId: subscription.id,
    clientSecret,
  })
}
