// app/api/upsert-customer/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'

export async function POST(req: NextRequest) {
  const { email, phone, name } = await req.json()

  if (!email) {
    return NextResponse.json({ error: 'email required' }, { status: 400 })
  }

  // Double-check: avoid duplicates if check-user was skipped / race condition
  const existing = await stripe.customers.list({ email, limit: 1 })

  let customer
  if (existing.data.length > 0) {
    customer = await stripe.customers.update(existing.data[0].id, {
      phone,
      name,
    })
  } else {
    customer = await stripe.customers.create({ email, phone, name })
  }

  return NextResponse.json({ customerId: customer.id })
}
