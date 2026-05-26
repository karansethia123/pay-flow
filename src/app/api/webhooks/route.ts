// app/api/webhooks/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import Stripe from 'stripe'

// Note: App Router route handlers do not auto-parse the request body.
// `req.text()` returns the raw body, which is exactly what Stripe needs
// to verify the webhook signature.
export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')!

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  switch (event.type) {
    case 'invoice.payment_succeeded': {
      const invoice = event.data.object as Stripe.Invoice
      // In API 2025-04-30+, the subscription reference lives in
      // invoice.parent.subscription_details.subscription
      const subscriptionId =
        invoice.parent?.subscription_details?.subscription as string | undefined
      if (subscriptionId) {
        console.log('Subscription active:', subscriptionId)
        // TODO: activate in your DB
      }
      break
    }

    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription
      console.log('Subscription cancelled:', sub.id)
      break
    }
  }

  return NextResponse.json({ received: true })
}
