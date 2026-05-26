'use client'

import { useState } from 'react'
import { Elements } from '@stripe/react-stripe-js'
import { stripePromise } from '@/lib/stripe-client'
import { useUserCheck } from '@/hooks/useUserCheck'
import { useOrgCheck } from '@/hooks/useOrgCheck'
import { ContactFields } from './ContactFields'
import { StripePaymentForm } from './StripePaymentForm'
import { UserStatusBanner } from './UserStatusBanner'
import { OrgExistsDialog } from './OrgExistsDialog'

interface Props {
  priceId: string
  amount: number   // smallest currency unit (e.g. cents)
  currency: string // ISO currency code, lowercase (e.g. 'usd')
}

export function PaymentShell({ priceId, amount, currency }: Props) {
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { status, customerId, checkUser } = useUserCheck()
  const orgCheck = useOrgCheck()

  // On blur, run both the Stripe customer lookup and the org-membership check.
  // They are independent — the org dialog is informational only and does not
  // block or modify the Stripe flow.
  const handleBlur = (nextEmail: string, nextPhone: string) => {
    checkUser(nextEmail, nextPhone)
    orgCheck.runCheck(nextEmail, nextPhone)
  }

  return (
    <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
      <h1 className="text-2xl font-semibold mb-1">Subscribe</h1>
      <p className="text-sm text-gray-500 mb-6">
        Enter your details to start your subscription.
      </p>

      <UserStatusBanner status={status} />

      <ContactFields
        email={email}
        phone={phone}
        onEmailChange={setEmail}
        onPhoneChange={setPhone}
        onBlur={handleBlur}
        checkStatus={status}
        disabled={isSubmitting}
      />

      {/*
        Deferred-intent mode: <Elements> mounts without a clientSecret.
        We fetch the secret at submit time and confirm against `elements`.
        See: https://stripe.com/docs/payments/accept-a-payment-deferred
      */}
      <Elements
        stripe={stripePromise}
        options={{
          mode: 'subscription',
          amount,
          currency,
          paymentMethodTypes: ['card'],
          appearance: { theme: 'stripe' },
        }}
      >
        <StripePaymentForm
          email={email}
          phone={phone}
          priceId={priceId}
          existingCustomerId={customerId}
          onSubmittingChange={setIsSubmitting}
        />
      </Elements>

      <OrgExistsDialog
        open={orgCheck.isDialogOpen}
        onContinue={orgCheck.acknowledge}
        onCancel={orgCheck.dismiss}
      />
    </div>
  )
}
