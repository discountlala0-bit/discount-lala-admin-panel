import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { getBanners, createBanner, updateBanner, deleteBanner } from '@/api/banners'
import { getBooklets } from '@/api/booklets'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import {
  MoreHorizontal,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Video,
  ImageIcon,
  Eye,
  BookOpen,
  Check,
  X,
} from 'lucide-react'
import PageHeader from '@/components/shared/PageHeader'
import StatusBadge from '@/components/shared/StatusBadge'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import DataPagination from '@/components/shared/DataPagination'
import MediaUpload, { isVideoUrl } from '@/components/shared/MediaUpload'
import { usePaginatedList } from '@/hooks/usePaginatedList'

const schema = z.object({
  image: z.string().min(1, 'Media (image or video) is required'),
  media_type: z.enum(['image', 'video']),
  booklet_ids: z.array(z.string()).min(1, 'Select at least one booklet for this banner'),
  priority: z.coerce.number().int().min(0),
  status: z.enum(['active', 'inactive']),
  redirect_type: z.string().optional(),
  redirect_id: z.string().nullable().optional(),
})

function BannerForm({ defaultValues, booklets = [], onSubmit, loading }) {
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      image: defaultValues?.image ?? '',
      media_type: defaultValues?.mediaType ?? (isVideoUrl(defaultValues?.image) ? 'video' : 'image'),
      booklet_ids: defaultValues?.bannerBooklets?.map((bb) => bb.bookletId || bb.booklet?.id).filter(Boolean) ?? [],
      priority: defaultValues?.priority ?? 0,
      status: defaultValues?.status ?? 'active',
    },
  })

  const status = watch('status')
  const image = watch('image')
  const media_type = watch('media_type')
  const selectedBooklets = watch('booklet_ids') ?? []

  const toggleBooklet = (id) => {
    const next = selectedBooklets.includes(id)
      ? selectedBooklets.filter((bId) => bId !== id)
      : [...selectedBooklets, id]
    setValue('booklet_ids', next, { shouldValidate: true })
  }

  const selectAll = () => {
    setValue('booklet_ids', booklets.map((b) => b.id), { shouldValidate: true })
  }

  const clearAll = () => {
    setValue('booklet_ids', [], { shouldValidate: true })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Media Upload (Image or Video) */}
      <MediaUpload
        label="Banner Media (Image or Video)"
        value={image}
        mediaType={media_type}
        onChange={(url) => setValue('image', url, { shouldValidate: true })}
        onMediaTypeChange={(type) => setValue('media_type', type)}
      />
      {errors.image && <p className="text-xs text-destructive">{errors.image.message}</p>}

      {/* Target Booklets Multi-Select */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="flex items-center gap-1.5">
            <BookOpen className="h-4 w-4 text-primary" />
            Target Booklets
          </Label>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={selectAll}
              className="text-primary hover:underline font-medium"
            >
              Select All
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={clearAll}
              className="text-muted-foreground hover:underline"
            >
              Clear
            </button>
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Only users who have purchased at least one of these selected booklets will see this popup banner upon opening the app.
        </p>

        <div className="rounded-md border p-2.5 max-h-48 overflow-y-auto space-y-1.5 bg-muted/20">
          {booklets.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2 text-center">No booklets available</p>
          ) : (
            booklets.map((b) => {
              const isSelected = selectedBooklets.includes(b.id)
              return (
                <div
                  key={b.id}
                  onClick={() => toggleBooklet(b.id)}
                  className={`flex items-center justify-between p-2 rounded-md border text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-primary/10 border-primary text-primary font-medium'
                      : 'hover:bg-muted border-transparent text-foreground'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`h-4 w-4 rounded flex items-center justify-center border ${
                        isSelected ? 'bg-primary border-primary text-primary-foreground' : 'border-muted-foreground/40'
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                    </div>
                    <span>{b.title}</span>
                  </div>
                  {b.city?.name && (
                    <Badge variant="outline" className="text-[10px] font-normal">
                      {b.city.name}
                    </Badge>
                  )}
                </div>
              )
            })
          )}
        </div>
        {errors.booklet_ids && <p className="text-xs text-destructive">{errors.booklet_ids.message}</p>}

        {selectedBooklets.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            <span className="text-[11px] text-muted-foreground self-center mr-1">
              {selectedBooklets.length} selected:
            </span>
            {selectedBooklets.map((bId) => {
              const b = booklets.find((item) => item.id === bId)
              return b ? (
                <Badge key={bId} variant="secondary" className="gap-1 text-[11px]">
                  {b.title}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => toggleBooklet(bId)} />
                </Badge>
              ) : null
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Priority</Label>
          <Input {...register('priority')} type="number" placeholder="0" min="0" />
          <p className="text-[10px] text-muted-foreground">Higher number = higher priority</p>
        </div>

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
      </div>

      <SheetFooter>
        <Button type="submit" disabled={loading} className="w-full">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Banner
        </Button>
      </SheetFooter>
    </form>
  )
}

export default function Banners() {
  const qc = useQueryClient()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [previewMedia, setPreviewMedia] = useState(null)

  const { data, isLoading } = useQuery({ queryKey: ['banners'], queryFn: () => getBanners() })
  const { data: bookletsData } = useQuery({ queryKey: ['booklets'], queryFn: () => getBooklets() })

  const banners = data?.data ?? []
  const booklets = bookletsData?.data ?? []
  const paginated = usePaginatedList(banners, {})

  const createMut = useMutation({
    mutationFn: createBanner,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['banners'] })
      setSheetOpen(false)
      toast.success('Banner created successfully')
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed to create banner'),
  })

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => updateBanner(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['banners'] })
      setSheetOpen(false)
      toast.success('Banner updated successfully')
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed to update banner'),
  })

  const deleteMut = useMutation({
    mutationFn: deleteBanner,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['banners'] })
      setDeleteTarget(null)
      toast.success('Banner deleted')
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed to delete banner'),
  })

  const toggleStatusMut = useMutation({
    mutationFn: ({ id, status }) => updateBanner(id, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['banners'] })
      toast.success('Banner status updated')
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed to update status'),
  })

  const handleSubmit = (values) => {
    const payload = {
      ...values,
      redirect_type: values.redirect_type || 'none',
      redirect_id: values.redirect_id || null,
    }
    if (editing) updateMut.mutate({ id: editing.id, data: payload })
    else createMut.mutate(payload)
  }

  return (
    <div>
      <PageHeader
        title="Banners"
        description="Booklet-targeted popup banners shown when users launch the app"
        action={
          <Button onClick={() => { setEditing(null); setSheetOpen(true) }}>
            <Plus className="mr-2 h-4 w-4" />Add Banner
          </Button>
        }
      />

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Preview</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Target Booklets</TableHead>
              <TableHead className="text-center">Cross / Views Count</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-6 w-20" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : banners.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-10">
                  No banners yet. Click "Add Banner" to create your first popup banner.
                </TableCell>
              </TableRow>
            ) : (
              paginated.pageItems.map((b) => {
                const isVideo = b.mediaType === 'video' || isVideoUrl(b.image)
                const linkedBooklets = b.bannerBooklets?.map((bb) => bb.booklet).filter(Boolean) ?? []

                return (
                  <TableRow key={b.id}>
                    {/* Media Preview Thumbnail */}
                    <TableCell>
                      <div
                        className="relative h-12 w-20 rounded border bg-muted flex items-center justify-center overflow-hidden cursor-pointer group hover:ring-2 hover:ring-primary"
                        onClick={() => setPreviewMedia({ url: b.image, isVideo })}
                        title="Click to view full preview"
                      >
                        {isVideo ? (
                          <div className="flex flex-col items-center justify-center text-muted-foreground">
                            <Video className="h-5 w-5 text-primary" />
                            <span className="text-[9px] font-semibold">Video</span>
                          </div>
                        ) : (
                          <img
                            src={b.image}
                            alt="banner"
                            className="h-full w-full object-cover"
                            onError={(e) => { e.target.style.display = 'none' }}
                          />
                        )}
                      </div>
                    </TableCell>

                    {/* Media Type Badge */}
                    <TableCell>
                      <Badge variant="outline" className="gap-1 text-xs">
                        {isVideo ? <Video className="h-3 w-3 text-primary" /> : <ImageIcon className="h-3 w-3 text-primary" />}
                        {isVideo ? 'Video' : 'Image'}
                      </Badge>
                    </TableCell>

                    {/* Targeted Booklets */}
                    <TableCell className="max-w-xs">
                      {linkedBooklets.length === 0 ? (
                        <span className="text-xs text-muted-foreground">No booklets linked</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {linkedBooklets.slice(0, 2).map((bk) => (
                            <Badge key={bk.id} variant="secondary" className="text-[11px]">
                              {bk.title}
                            </Badge>
                          ))}
                          {linkedBooklets.length > 2 && (
                            <Badge variant="outline" className="text-[10px]">
                              +{linkedBooklets.length - 2} more
                            </Badge>
                          )}
                        </div>
                      )}
                    </TableCell>

                    {/* Views / Cross Count */}
                    <TableCell className="text-center font-medium">
                      <div className="flex items-center justify-center gap-1.5" title="Number of times users saw and crossed this banner">
                        <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-sm font-semibold">{b.viewsCount ?? 0}</span>
                      </div>
                    </TableCell>

                    {/* Priority */}
                    <TableCell>{b.priority ?? 0}</TableCell>

                    {/* Active / Inactive Switch */}
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={b.status === 'active'}
                          onCheckedChange={(checked) =>
                            toggleStatusMut.mutate({ id: b.id, status: checked ? 'active' : 'inactive' })
                          }
                          disabled={toggleStatusMut.isPending}
                        />
                        <StatusBadge status={b.status} />
                      </div>
                    </TableCell>

                    {/* Actions Menu */}
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => { setEditing(b); setSheetOpen(true) }}>
                            <Pencil className="mr-2 h-4 w-4" />Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setDeleteTarget(b)}
                            className="text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })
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

      {/* Add / Edit Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{editing ? 'Edit Banner' : 'Add Banner'}</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-4">
            <BannerForm
              key={editing?.id ?? 'new'}
              defaultValues={editing}
              booklets={booklets}
              onSubmit={handleSubmit}
              loading={createMut.isPending || updateMut.isPending}
            />
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete Dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Delete Banner"
        description="Delete this banner? This cannot be undone."
        onConfirm={() => deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
      />

      {/* Full Media Preview Dialog */}
      <Dialog open={!!previewMedia} onOpenChange={(v) => !v && setPreviewMedia(null)}>
        <DialogContent className="max-w-xl p-3 bg-black/90 border-0 text-white flex flex-col items-center justify-center">
          <DialogHeader className="w-full flex flex-row items-center justify-between pb-2">
            <DialogTitle className="text-sm font-medium text-white/90">Media Preview</DialogTitle>
          </DialogHeader>
          {previewMedia?.isVideo ? (
            <video
              src={previewMedia.url}
              controls
              autoPlay
              className="max-h-[70vh] w-full rounded object-contain"
            />
          ) : (
            <img
              src={previewMedia?.url}
              alt="banner preview"
              className="max-h-[70vh] w-full rounded object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
