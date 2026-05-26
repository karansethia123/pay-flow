'use client'

import { useRef, useState } from 'react'

export type UserStatus = 'idle' | 'checking' | 'existing' | 'new' | 'error'

export interface UserCheckResult {
  status: UserStatus
  customerId: string | null
  checkUser: (email: string, phone: string) => Promise<void>
}

export function useUserCheck(): UserCheckResult {
  const [status, setStatus] = useState<UserStatus>('idle')
  const [customerId, setCustomerId] = useState<string | null>(null)
  const controllerRef = useRef<AbortController | null>(null)

  const checkUser = async (email: string, phone: string) => {
    // Guard: both fields must have values
    if (!email.trim() || !phone.trim()) return

    // Cancel any in-flight request
    controllerRef.current?.abort()
    controllerRef.current = new AbortController()

    setStatus('checking')
    setCustomerId(null)

    try {
      const res = await fetch('/api/check-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), phone: phone.trim() }),
        signal: controllerRef.current.signal,
      })

      if (!res.ok) throw new Error('Check failed')

      const data = await res.json()

      if (data.exists) {
        setCustomerId(data.customerId)
        setStatus('existing')
      } else {
        setStatus('new')
      }
    } catch (err: unknown) {
      // AbortError is intentional — don't treat as a real error
      if (err instanceof Error && err.name === 'AbortError') return
      setStatus('error')
    }
  }

  return { status, customerId, checkUser }
}
