'use client'

import { useState } from 'react'

interface UseSubscriptionOptions {
  priceId: string
}

interface SubmitOptions {
  email: string
  phone: string
  name?: string
  existingCustomerId: string | null  // from useUserCheck
}

export function useSubscription({ priceId }: UseSubscriptionOptions) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const prepareSubscription = async ({
    email,
    phone,
    name,
    existingCustomerId,
  }: SubmitOptions): Promise<string | null> => {
    setIsLoading(true)
    setError(null)

    try {
      let customerId = existingCustomerId

      // Only create/upsert if user didn't already exist
      if (!customerId) {
        const customerRes = await fetch('/api/upsert-customer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, phone, name }),
        })
        if (!customerRes.ok) throw new Error('Failed to create customer')
        const customerData = await customerRes.json()
        customerId = customerData.customerId
      }

      const subRes = await fetch('/api/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId, priceId }),
      })
      if (!subRes.ok) throw new Error('Failed to create subscription')

      const subData = await subRes.json()
      return subData.clientSecret as string

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      setError(message)
      return null
    } finally {
      setIsLoading(false)
    }
  }

  return { prepareSubscription, isLoading, error }
}
