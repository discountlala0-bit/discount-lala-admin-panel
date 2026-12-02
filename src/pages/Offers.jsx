import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { getOffers, createOffer, updateOffer, deleteOffer } from '@/api/offers'
import { getPlaces } from '@/api/places'
import { getBooklets } from '@/api/booklets'
import { getAddOns } from '@/api/addons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { MoreHorizontal, Plus, Pencil, Trash2, Loader2 } from 'lucide-react'
import PageHeader from '@/components/shared/PageHeader'
import StatusBadge from '@/components/shared/StatusBadge'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import SearchInput from '@/components/shared/SearchInput'
import DataPagination from '@/components/shared/DataPagination'
import { usePaginatedList } from '@/hooks/usePaginatedList'

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  price: z.coerce.number().min(0),
  timing: z.string().optional(),
  place_id: z.string().min(1, 'Place is required'),
  offer_type: z.enum(['booklet', 'add_on', 'both']),
  target_booklet_id: z.string().optional(),
  target_add_on_id: z.string().optional(),
  status: z.enum(['active', 'inactive']),
  terms_and_conditions: z.string().optional(),
  popularity: z.coerce.number().int().min(0).optional(),
})

function OfferForm({ defaultValues, places, booklets, addOns, onSubmit, loading }) {
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      status: 'active',
      popularity: 0,
      ...defaultValues,
      offer_type: defaultValues?.offerType ?? defaultValues?.offer_type ?? 'add_on',
      place_id: defaultValues?.placeId ?? defaultValues?.place_id ?? '',
      target_booklet_id: defaultValues?.bookletOffers?.[0]?.bookletId ?? '__auto__',
      target_add_on_id: defaultValues?.addOnOffers?.[0]?.addOnId ?? '__auto__',
      terms_and_conditions: defaultValues?.termsAndConditions ?? defaultValues?.terms_and_conditions ?? '',
    },
  })
  const status = watch('status')
  const offer_type = watch('offer_type')
  const place_id = watch('place_id')
  const target_booklet_id = watch('target_booklet_id')
  const target_add_on_id = watch('target_add_on_id')

  const placeCityIds = useMemo(() => {
    const selectedPlace = places.find((p) => String(p.id) === String(place_id))
    if (!selectedPlace) return new Set()
    return new Set([
      ...(selectedPlace.cityId ? [String(selectedPlace.cityId)] : []),
      ...(selectedPlace.cities ?? []).map((c) => String(c.id)),
      ...(selectedPlace.placeCities ?? []).map((pc) => String(pc.cityId)),
    ])
  }, [places, place_id])

  const sortedBooklets = useMemo(() => {
    return [...booklets].sort((a, b) => {
      const aMatch = placeCityIds.has(String(a.cityId)) ? 0 : 1
      const bMatch = placeCityIds.has(String(b.cityId)) ? 0 : 1
      return aMatch - bMatch
    })
  }, [booklets, placeCityIds])

  const sortedAddOns = useMemo(() => {
    return [...addOns].sort((a, b) => {
      const aMatch = placeCityIds.has(String(a.cityId)) ? 0 : 1
      const bMatch = placeCityIds.has(String(b.cityId)) ? 0 : 1
      return aMatch - bMatch
    })
  }, [addOns, placeCityIds])

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label>Title</Label>
        <Input {...register('title')} placeholder="50% off on starters" />
        {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
      </div>
      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea {...register('description')} placeholder="Offer details..." />
      </div>
      <div className="space-y-2">
        <Label>Terms &amp; Conditions</Label>
        <Textarea {...register('terms_and_conditions')} placeholder="Terms and conditions for this offer..." rows={3} />
      </div>
      <div className="space-y-2">
        <Label>Price (₹)</Label>
        <Input {...register('price')} type="number" placeholder="0" />
        {errors.price && <p className="text-xs text-destructive">{errors.price.message}</p>}
      </div>
      <div className="space-y-2">
        <Label>Timing</Label>
        <Input {...register('timing')} placeholder="Mon–Fri 12pm–3pm" />
      </div>
      <div className="space-y-2">
        <Label>Place</Label>
        <Select value={place_id} onValueChange={(v) => setValue('place_id', v)}>
          <SelectTrigger><SelectValue placeholder="Select place" /></SelectTrigger>
          <SelectContent>
            {places.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {errors.place_id && <p className="text-xs text-destructive">{errors.place_id.message}</p>}
      </div>
      <div className="space-y-2">
        <Label>Offer Type</Label>
        <Select value={offer_type} onValueChange={(v) => setValue('offer_type', v)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="booklet">Booklet</SelectItem>
            <SelectItem value="add_on">Add-On</SelectItem>
            <SelectItem value="both">Both (Booklet &amp; Add-On)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {(offer_type === 'booklet' || offer_type === 'both') && (
        <div className="space-y-2">
          <Label>Booklet</Label>
          <Select value={target_booklet_id} onValueChange={(v) => setValue('target_booklet_id', v)}>
            <SelectTrigger><SelectValue placeholder="Auto (Match city's Booklet)" /></SelectTrigger>
            <SelectContent className="max-h-60 overflow-y-auto">
              <SelectItem value="__auto__">Auto (Match place/city Booklet)</SelectItem>
              {sortedBooklets.map((b) => (
                <SelectItem key={b.id} value={String(b.id)}>
                  {b.city?.name ? `[${b.city.name}] ` : ''}{b.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {(offer_type === 'add_on' || offer_type === 'both') && (
        <div className="space-y-2">
          <Label>Add-On Package</Label>
          <Select value={target_add_on_id} onValueChange={(v) => setValue('target_add_on_id', v)}>
            <SelectTrigger><SelectValue placeholder="Auto (Match / Create city Add-On)" /></SelectTrigger>
            <SelectContent className="max-h-60 overflow-y-auto">
              <SelectItem value="__auto__">Auto (Match / Create city Add-On)</SelectItem>
              {sortedAddOns.map((a) => (
                <SelectItem key={a.id} value={String(a.id)}>
                  {a.city?.name ? `[${a.city.name}] ` : ''}{a.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {offer_type !== 'booklet' && (
        <div className="space-y-2">
          <Label>Popularity</Label>
          <Input {...register('popularity')} type="number" placeholder="0" min="0" />
          <p className="text-xs text-muted-foreground">Higher value = shown first on home screen</p>
        </div>
      )}
      <div className="space-y-2">
        <Label>Status</Label>
        <Select value={status} onValueChange={(v) => setValue('status', v)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <SheetFooter>
        <Button type="submit" disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save
        </Button>
      </SheetFooter>
    </form>
  )
}

export default function Offers() {
  const qc = useQueryClient()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { data, isLoading } = useQuery({ queryKey: ['offers'], queryFn: () => getOffers() })
  const { data: placesData } = useQuery({ queryKey: ['places'], queryFn: () => getPlaces() })
  const { data: bookletsData } = useQuery({ queryKey: ['booklets'], queryFn: () => getBooklets() })
  const { data: addOnsData } = useQuery({ queryKey: ['add-ons'], queryFn: () => getAddOns() })
  const offers = data?.data ?? []
  const places = placesData?.data ?? []
  const booklets = bookletsData?.data ?? []
  const addOns = addOnsData?.data ?? []
  const paginated = usePaginatedList(offers, { searchKeys: ['title', 'place.name'] })

  const invalidateRelated = () => {
    qc.invalidateQueries({ queryKey: ['offers'] })
    qc.invalidateQueries({ queryKey: ['booklets'] })
    qc.invalidateQueries({ queryKey: ['booklet'] })
    qc.invalidateQueries({ queryKey: ['booklet-places'] })
    qc.invalidateQueries({ queryKey: ['add-ons'] })
    qc.invalidateQueries({ queryKey: ['addon'] })
  }

  const createMut = useMutation({
    mutationFn: createOffer,
    onSuccess: () => { invalidateRelated(); setSheetOpen(false); toast.success('Offer created') },
    onError: (e) => toast.error(e.response?.data?.error || e.response?.data?.message || 'Failed'),
  })
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => updateOffer(id, data),
    onSuccess: () => {
      invalidateRelated()
      setSheetOpen(false)
      toast.success('Offer updated')
    },
    onError: (e) => toast.error(e.response?.data?.error || e.response?.data?.message || 'Failed'),
  })
  const deleteMut = useMutation({
    mutationFn: deleteOffer,
    onSuccess: () => { invalidateRelated(); setDeleteTarget(null); toast.success('Offer deleted') },
    onError: (e) => toast.error(e.response?.data?.error || e.response?.data?.message || 'Failed'),
  })

  const handleSubmit = (values) => {
    const payload = {
      ...values,
      target_booklet_id: values.target_booklet_id && values.target_booklet_id !== '__auto__' ? values.target_booklet_id : undefined,
      target_add_on_id: values.target_add_on_id && values.target_add_on_id !== '__auto__' ? values.target_add_on_id : undefined,
    }
    if (editing) updateMut.mutate({ id: editing.id, data: payload })
    else createMut.mutate(payload)
  }

  return (
    <div>
      <PageHeader
        title="Offers"
        description="Individual discount offers linked to places"
        action={<Button onClick={() => { setEditing(null); setSheetOpen(true) }}><Plus className="mr-2 h-4 w-4" />Add Offer</Button>}
      />
      <div className="mb-4">
        <SearchInput value={paginated.search} onChange={paginated.setSearch} placeholder="Search offers..." />
      </div>
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Place</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>{Array.from({ length: 6 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>)}</TableRow>
              ))
            ) : offers.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-10">No offers yet.</TableCell></TableRow>
            ) : paginated.pageItems.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-10">No results match your search.</TableCell></TableRow>
            ) : (
              paginated.pageItems.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-medium max-w-48 truncate">{o.title}</TableCell>
                  <TableCell className="text-sm">{o.place?.name ?? '—'}</TableCell>
                  <TableCell>₹{o.price}</TableCell>
                  <TableCell>
                    <div className="text-sm capitalize">{o.offerType?.replace(/_/g, ' ') ?? '—'}</div>
                    {((o.bookletOffers?.length > 0) || (o.addOnOffers?.length > 0)) && (
                      <div className="text-xs text-muted-foreground max-w-44 truncate">
                        {[
                          ...(o.bookletOffers ?? []).map((bo) => bo.booklet?.title).filter(Boolean),
                          ...(o.addOnOffers ?? []).map((ao) => ao.addOn?.title).filter(Boolean),
                        ].join(', ')}
                      </div>
                    )}
                  </TableCell>
                  <TableCell><StatusBadge status={o.status} /></TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => { setEditing(o); setSheetOpen(true) }}><Pencil className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setDeleteTarget(o)} className="text-destructive"><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <DataPagination
        page={paginated.page}
        totalPages={paginated.totalPages}
        totalCount={paginated.totalCount}
        onPageChange={paginated.setPage}
      />
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="overflow-y-auto">
          <SheetHeader><SheetTitle>{editing ? 'Edit Offer' : 'Add Offer'}</SheetTitle></SheetHeader>
          <div className="px-4 pb-2">
            <OfferForm
              key={editing?.id ?? 'new'}
              defaultValues={editing}
              places={places}
              booklets={booklets}
              addOns={addOns}
              onSubmit={handleSubmit}
              loading={createMut.isPending || updateMut.isPending}
            />
          </div>
        </SheetContent>
      </Sheet>
      <ConfirmDialog
        open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Delete Offer" description={`Delete "${deleteTarget?.title}"?`}
        onConfirm={() => deleteMut.mutate(deleteTarget.id)} loading={deleteMut.isPending}
      />
    </div>
  )
}
