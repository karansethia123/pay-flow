// components/payment/UserStatusBanner.tsx
'use client'

import { UserStatus } from '@/hooks/useUserCheck'

const messages: Partial<Record<UserStatus, { text: string; color: string }>> = {
  checking: {
    text: 'Checking your details…',
    color: 'bg-blue-50 text-blue-700',
  },
  existing: {
    text: '👋 Welcome back! Your details are on file.',
    color: 'bg-green-50 text-green-700',
  },
  new: {
    text: 'Creating a new account for you on checkout.',
    color: 'bg-gray-50 text-gray-600',
  },
  error: {
    text: 'Could not verify your details. You can still proceed.',
    color: 'bg-yellow-50 text-yellow-700',
  },
}

export function UserStatusBanner({ status }: { status: UserStatus }) {
  const config = messages[status]
  if (!config) return null

  return (
    <div className={`text-sm rounded-lg px-3 py-2 mb-4 ${config.color}`}>
      {config.text}
    </div>
  )
}
