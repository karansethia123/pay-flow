// components/payment/SubmitButton.tsx
'use client'

interface Props {
  isLoading: boolean
  disabled: boolean
}

export function SubmitButton({ isLoading, disabled }: Props) {
  return (
    <button
      type="submit"
      disabled={disabled || isLoading}
      className="w-full bg-primary hover:bg-emerald-900 disabled:opacity-50
                 disabled:cursor-not-allowed text-white font-medium py-2.5
                 rounded-lg text-sm transition-colors"
    >
      {isLoading ? 'Setting up subscription…' : 'Subscribe'}
    </button>
  )
}
