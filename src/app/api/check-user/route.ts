// app/api/check-user/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'

export async function POST(req: NextRequest) {
  const { email, phone } = await req.json()

  if (!email || !phone) {
    return NextResponse.json({ error: 'email and phone required' }, { status: 400 })
  }

  // Search Stripe customers by email (fast; Stripe indexes this)
  const customers = await stripe.customers.list({ email, limit: 10 })

  // Narrow by phone if multiple results
  const match = customers.data.find(
    (c) => c.phone === phone || c.metadata?.phone === phone
  )

  if (match) {
    return NextResponse.json({
      exists: true,
      customerId: match.id,
      // Return any data you want to pre-fill in the UI
      name: match.name,
    })
  }

  return NextResponse.json({ exists: false })
}
