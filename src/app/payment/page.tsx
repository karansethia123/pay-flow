import { PaymentShell } from '@/components/PaymentShell'
import { stripe } from '@/lib/stripe'

// Server component: fetch the Price up-front so the client can mount
// <Elements> in deferred mode (which requires amount + currency).
export default async function PaymentPage() {
  const priceId = process.env.STRIPE_PRICE_ID!
  const price = await stripe.prices.retrieve(priceId)

  if (!price.unit_amount || !price.currency) {
    throw new Error(`Price ${priceId} is missing unit_amount or currency`)
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <PaymentShell
        priceId={priceId}
        amount={price.unit_amount}
        currency={price.currency}
      />
    </main>
  )
}
