// components/payment/ContactFields.tsx
'use client'

import { UserStatus } from '@/hooks/useUserCheck'

interface Props {
  email: string
  phone: string
  onEmailChange: (v: string) => void
  onPhoneChange: (v: string) => void
  onBlur: (email: string, phone: string) => void
  checkStatus: UserStatus
  disabled?: boolean
}

export function ContactFields({
  email,
  phone,
  onEmailChange,
  onPhoneChange,
  onBlur,
  checkStatus,
  disabled = false,
}: Props) {
  const isLocked = disabled || checkStatus === 'checking'

  return (
    <div className="space-y-4 mb-6">
      {/* Email */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Email
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          onBlur={() => onBlur(email, phone)}
          placeholder="you@example.com"
          disabled={isLocked}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-500
                     disabled:opacity-50 disabled:cursor-not-allowed"
        />
      </div>

      {/* Phone */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Phone
        </label>
        <input
          type="tel"
          value={phone}
          onChange={(e) => onPhoneChange(e.target.value)}
          onBlur={() => onBlur(email, phone)}
          placeholder="+1 (555) 000-0000"
          disabled={isLocked}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-500
                     disabled:opacity-50 disabled:cursor-not-allowed"
        />
      </div>
    </div>
  )
}
