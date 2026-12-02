import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getBooklets } from '@/api/booklets'
import { getAddOns, moveOfferToAddOn } from '@/api/addons'
import { moveOfferToBooklet } from '@/api/offers'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Loader2, ArrowRightLeft } from 'lucide-react'

const QUANTITY_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 30, 40, 50]

const TARGET_CONFIG = {
  booklet: {
    title: 'Move Offer to Booklet',
    targetLabel: 'Target Booklet',
    quantityLabel: 'Coupon Quantity in Booklet',
    placeholder: 'Select a booklet',
    loadingText: 'Loading booklets...',
    helperText: 'This will unlink the offer from Add-Ons, set its type to Booklet, and link it to the selected Booklet.',
    buttonLabel: 'Move to Booklet',
    successMessage: 'Offer moved to booklet',
    queryKey: ['booklets'],
    fetchTargets: getBooklets,
    executeMove: (targetId, offerId, quantity) => moveOfferToBooklet(targetId, offerId, quantity),
  },
  add_on: {
    title: 'Move Offer to Add-On',
    targetLabel: 'Target Add-On',
    quantityLabel: 'Coupon Quantity in Add-On',
    placeholder: 'Select an add-on',
    loadingText: 'Loading add-ons...',
    helperText: 'This will unlink the offer from Booklets, set its type to Add-On, and link it to the selected Add-On.',
    buttonLabel: 'Move to Add-On',
    successMessage: 'Offer moved to add-on',
    queryKey: ['add-ons'],
    fetchTargets: getAddOns,
    executeMove: (targetId, offerId, quantity) => moveOfferToAddOn(targetId, offerId, quantity),
  },
}

function MoveOfferForm({
  targetType = 'booklet',
  offer,
  sourceAddOnId,
  sourceBookletId,
  sourceCityId,
  initialQuantity = 1,
  onClose,
}) {
  const qc = useQueryClient()
  const config = TARGET_CONFIG[targetType] ?? TARGET_CONFIG.booklet
  const [selectedTargetId, setSelectedTargetId] = useState('')
  const [selectedQuantity, setSelectedQuantity] = useState(String(initialQuantity || 1))

  const { data: targetsData, isLoading } = useQuery({
    queryKey: config.queryKey,
    queryFn: () => config.fetchTargets(),
  })

  const effectiveCityId = sourceCityId ?? offer?.place?.cityId ?? offer?.place?.city?.id

  const sortedTargets = useMemo(() => {
    const list = [...(targetsData?.data ?? [])]
    if (!effectiveCityId) return list
    return list.sort((a, b) => {
      const aMatch = String(a.cityId) === String(effectiveCityId) ? 0 : 1
      const bMatch = String(b.cityId) === String(effectiveCityId) ? 0 : 1
      return aMatch - bMatch
    })
  }, [targetsData, effectiveCityId])

  const moveMut = useMutation({
    mutationFn: ({ targetId, offerId, quantity }) => config.executeMove(targetId, offerId, quantity),
    onSuccess: () => {
      if (sourceAddOnId) qc.invalidateQueries({ queryKey: ['addon', sourceAddOnId] })
      if (sourceBookletId) {
        qc.invalidateQueries({ queryKey: ['booklet', sourceBookletId] })
        qc.invalidateQueries({ queryKey: ['booklet-places', sourceBookletId] })
      }
      qc.invalidateQueries({ queryKey: ['addon'] })
      qc.invalidateQueries({ queryKey: ['add-ons'] })
      qc.invalidateQueries({ queryKey: ['booklet'] })
      qc.invalidateQueries({ queryKey: ['booklet-places'] })
      qc.invalidateQueries({ queryKey: ['booklets'] })
      qc.invalidateQueries({ queryKey: ['offers'] })
      toast.success(config.successMessage)
      onClose()
    },
    onError: (e) => {
      toast.error(e.response?.data?.error || e.response?.data?.message || 'Failed to move offer')
    },
  })

  return (
    <>
      <div className="space-y-4 py-2">
        <div className="rounded-md border bg-muted/40 p-3 text-sm">
          <div className="font-medium">{offer?.title}</div>
          {offer?.place?.name && (
            <div className="text-xs text-muted-foreground mt-0.5">{offer.place.name}</div>
          )}
        </div>
        <div className="space-y-2">
          <Label>{config.targetLabel}</Label>
          <Select value={selectedTargetId} onValueChange={setSelectedTargetId} disabled={isLoading}>
            <SelectTrigger>
              <SelectValue placeholder={isLoading ? config.loadingText : config.placeholder} />
            </SelectTrigger>
            <SelectContent className="max-h-60 overflow-y-auto">
              {sortedTargets.map((t) => (
                <SelectItem key={t.id} value={String(t.id)}>
                  {t.city?.name ? `[${t.city.name}] ` : ''}{t.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>{config.quantityLabel}</Label>
          <Select value={selectedQuantity} onValueChange={setSelectedQuantity}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-60 overflow-y-auto">
              {QUANTITY_OPTIONS.map((q) => (
                <SelectItem key={q} value={String(q)}>{q}x</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="text-xs text-muted-foreground">{config.helperText}</p>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={moveMut.isPending}>
          Cancel
        </Button>
        <Button
          disabled={!selectedTargetId || !offer?.id || moveMut.isPending}
          onClick={() =>
            moveMut.mutate({
              targetId: selectedTargetId,
              offerId: offer.id,
              quantity: Number(selectedQuantity),
            })
          }
        >
          {moveMut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {config.buttonLabel}
        </Button>
      </DialogFooter>
    </>
  )
}

export default function MoveToBookletDialog({
  targetType = 'booklet',
  offer,
  sourceAddOnId,
  sourceBookletId,
  sourceCityId,
  initialQuantity = 1,
  open,
  onOpenChange,
}) {
  const config = TARGET_CONFIG[targetType] ?? TARGET_CONFIG.booklet
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-primary" />
            {config.title}
          </DialogTitle>
        </DialogHeader>
        {open && (
          <MoveOfferForm
            key={`${targetType}-${offer?.id ?? 'none'}-${initialQuantity}`}
            targetType={targetType}
            offer={offer}
            sourceAddOnId={sourceAddOnId}
            sourceBookletId={sourceBookletId}
            sourceCityId={sourceCityId}
            initialQuantity={initialQuantity}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
