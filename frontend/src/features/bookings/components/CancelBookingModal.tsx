import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'
import { Textarea } from '../../../components/ui/FormFields'

export function CancelBookingModal({
  open,
  onClose,
  onConfirm,
  isSubmitting,
  referenceCode,
}: {
  open: boolean
  onClose: () => void
  onConfirm: (reason: string) => Promise<void>
  isSubmitting: boolean
  referenceCode: string
}) {
  const [reason, setReason] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onConfirm(reason)
    setReason('')
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Cancel booking ${referenceCode}`}
      description="The time slot will be released immediately for other clients."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Textarea
          label="Cancellation reason (optional)"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Let the provider know why you need to cancel..."
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Keep booking
          </Button>
          <Button type="submit" variant="danger" isLoading={isSubmitting}>
            Confirm cancellation
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
