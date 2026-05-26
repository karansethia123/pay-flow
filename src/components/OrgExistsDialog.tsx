'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface Props {
  open: boolean
  onContinue: () => void
  onCancel: () => void
}

/**
 * Informs the user that the email/phone already belongs to an existing
 * organization. Continuing creates a brand-new organization (does not modify
 * the existing one). Purely informational — does not interact with Stripe.
 */
export function OrgExistsDialog({ open, onContinue, onCancel }: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel()
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Organization already exists</DialogTitle>
          <DialogDescription>
            We found an existing organization with these credentials.
            Continuing will create a brand-new organization — it will not
            modify the existing one.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={onContinue}>Continue anyway</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
