// components/payment/StripePaymentForm.tsx
'use client'

import { useEffect, useState } from 'react'
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'
import { useSubscription } from '@/hooks/useSubscription'
import { SubmitButton } from './SubmitButton'

interface Props {
  email: string
  phone: string
  priceId: string
  existingCustomerId: string | null
  onSubmittingChange?: (submitting: boolean) => void
}

/**
 * PaymentElement + submit handling using Stripe's deferred-intent flow.
 *
 * Flow on submit:
 *   1. `elements.submit()` validates the payment form client-side.
 *   2. Backend creates the subscription and returns a clientSecret.
 *   3. `stripe.confirmPayment({ elements, clientSecret })` finalizes it.
 */
export function StripePaymentForm({
  email,
  phone,
  priceId,
  existingCustomerId,
  onSubmittingChange,
}: Props) {
  const stripe = useStripe()
  const elements = useElements()

  const [stripeError, setStripeError] = useState<string | null>(null)
  const [succeeded, setSucceeded] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { prepareSubscription, error: subError } = useSubscription({ priceId })

  useEffect(() => {
    onSubmittingChange?.(isSubmitting)
  }, [isSubmitting, onSubmittingChange])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!stripe || !elements) return

    setStripeError(null)
    setIsSubmitting(true)

    try {
      // Step 1: validate payment fields client-side.
      const { error: submitError } = await elements.submit()
      if (submitError) {
        setStripeError(submitError.message ?? 'Payment validation failed')
        return
      }

      // Step 2: upsert customer + create subscription on the backend.
      const clientSecret = await prepareSubscription({
        email,
        phone,
        existingCustomerId,
      })
      if (!clientSecret) return // useSubscription set its own error

      // Step 3: confirm the payment with our custom billing details.
      const { error: confirmError } = await stripe.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          return_url: `${process.env.NEXT_PUBLIC_APP_URL}/payment/success`,
          payment_method_data: {
            billing_details: { email, phone },
          },
        },
      })

      if (confirmError) {
        setStripeError(confirmError.message ?? 'Payment failed')
      } else {
        setSucceeded(true)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (succeeded) {
    return (
      <p className="text-green-600 text-sm font-medium mt-4">
        ✓ Subscription activated!
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <PaymentElement
        options={{
          fields: {
            billingDetails: {
              email: 'never', // we collect this ourselves
              phone: 'never',
            },
          },
        }}
      />

      {(stripeError || subError) && (
        <p className="text-sm text-red-600">{stripeError ?? subError}</p>
      )}

      <SubmitButton
        isLoading={isSubmitting}
        disabled={!stripe || !elements || !email.trim() || !phone.trim()}
      />
    </form>
  )
}
