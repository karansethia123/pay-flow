'use client'

import { useRef, useState } from 'react'
import { checkOrganization } from '@/lib/org-check'

export type OrgCheckStatus = 'idle' | 'checking' | 'exists' | 'unique' | 'error'

export interface UseOrgCheckResult {
  status: OrgCheckStatus
  /** True when the conflict dialog should be open. */
  isDialogOpen: boolean
  /** Run the org check (no-op if either field is empty). */
  runCheck: (email: string, phone: string) => Promise<void>
  /** User clicked "Continue anyway" — remember they acknowledged this combo. */
  acknowledge: () => void
  /** User clicked "Cancel" — close the dialog but don't acknowledge. */
  dismiss: () => void
}

/**
 * Tracks whether an organization already exists for the entered email/phone.
 * Independent of the Stripe customer check — runs alongside it on blur.
 *
 * The dialog re-opens if the user changes their email/phone and the new combo
 * still conflicts. Already-acknowledged combos won't re-prompt.
 */
export function useOrgCheck(): UseOrgCheckResult {
  const [status, setStatus] = useState<OrgCheckStatus>('idle')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const acknowledgedKeyRef = useRef<string | null>(null)
  const lastConflictKeyRef = useRef<string | null>(null)
  const inflightRef = useRef<AbortController | null>(null)

  const keyFor = (email: string, phone: string) =>
    `${email.trim().toLowerCase()}|${phone.trim()}`

  const runCheck = async (email: string, phone: string) => {
    if (!email.trim() || !phone.trim()) return

    // Cancel any in-flight check.
    inflightRef.current?.abort()
    inflightRef.current = new AbortController()

    const key = keyFor(email, phone)
    setStatus('checking')

    try {
      const { exists } = await checkOrganization({ email, phone })

      if (exists) {
        lastConflictKeyRef.current = key
        setStatus('exists')
        // Only open the dialog if the user hasn't already acknowledged this combo.
        if (acknowledgedKeyRef.current !== key) {
          setIsDialogOpen(true)
        }
      } else {
        setStatus('unique')
      }
    } catch {
      setStatus('error')
    }
  }

  const acknowledge = () => {
    acknowledgedKeyRef.current = lastConflictKeyRef.current
    setIsDialogOpen(false)
  }

  const dismiss = () => {
    setIsDialogOpen(false)
  }

  return { status, isDialogOpen, runCheck, acknowledge, dismiss }
}
