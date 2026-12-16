import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getRedeemedCoupons, getCouponDetails } from '@/api/coupons'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import {
  CheckCircle2,
  Eye,
  Copy,
  BookOpen,
  Ticket,
  User,
  Phone,
  Mail,
  Store,
  MapPin,
  Calendar,
  Clock,
  Tag,
} from 'lucide-react'
import PageHeader from '@/components/shared/PageHeader'
import StatusBadge from '@/components/shared/StatusBadge'
import SearchInput from '@/components/shared/SearchInput'
import DataPagination from '@/components/shared/DataPagination'
import { usePaginatedList } from '@/hooks/usePaginatedList'

function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function copyCode(code) {
  if (!code) return
  navigator.clipboard?.writeText(code)
  toast.success(`Copied ${code}`)
}

function RedeemedCouponDetailsDialog({ coupon, open, onOpenChange }) {
  const { data } = useQuery({
    queryKey: ['admin-coupon-details', coupon?.id],
    queryFn: () => getCouponDetails(coupon.id),
    enabled: !!coupon?.id && open,
  })

  const detail = data?.data ?? coupon
  if (!detail) return null

  const user = detail.user
  const offer = detail.offer
  const place = offer?.place
  const booklets = (offer?.bookletOffers ?? []).map((bo) => bo.booklet).filter(Boolean)
  const addOns = (offer?.addOnOffers ?? []).map((ao) => ao.addOn).filter(Boolean)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[94vw] sm:w-[80vw] md:w-[65vw] sm:max-w-3xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader className="border-b pb-4">
          <DialogTitle className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-green-100 text-green-700 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <div className="text-lg font-bold">Redeemed Coupon Details</div>
                <p className="text-xs text-muted-foreground font-normal">ID: {detail.id}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={detail.isBookletOrigin ? 'outline' : 'secondary'}>
                {detail.isBookletOrigin ? 'Booklet' : 'Add-On'}
              </Badge>
              <StatusBadge status={detail.status} />
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          {/* Redeem Code Banner */}
          <div className="rounded-lg border bg-muted/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider font-medium">
                Redeem Coupon Code
              </div>
              <div className="mt-1 font-mono text-2xl font-bold tracking-wider text-foreground">
                {detail.redeemCode || '—'}
              </div>
            </div>
            {detail.redeemCode && (
              <Button variant="outline" size="sm" onClick={() => copyCode(detail.redeemCode)}>
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                Copy Code
              </Button>
            )}
          </div>

          {/* Redemption Timestamps */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg border p-3 bg-card">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                Redeemed At
              </div>
              <div className="mt-1 text-sm font-semibold">{formatDateTime(detail.redeemedAt)}</div>
            </div>
            <div className="rounded-lg border p-3 bg-card">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" />
                Issued On
              </div>
              <div className="mt-1 text-sm font-medium">{formatDateTime(detail.createdAt)}</div>
            </div>
            <div className="rounded-lg border p-3 bg-card">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                Expires At
              </div>
              <div className="mt-1 text-sm font-medium">{formatDateTime(detail.expiresAt)}</div>
            </div>
          </div>

          {/* Customer Details */}
          <div className="rounded-lg border p-4 space-y-2.5 bg-card">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              Customer Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-xs text-muted-foreground block">Name</span>
                <span className="font-medium">{user?.name || '—'}</span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block">Phone Number</span>
                <span className="font-medium flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  {user?.phoneNumber || '—'}
                </span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block">Email</span>
                <span className="font-medium flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  {user?.email || '—'}
                </span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block">Account Status</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <Badge variant={user?.isActive === false ? 'destructive' : 'success'}>
                    {user?.isActive === false ? 'Deactivated' : 'Active'}
                  </Badge>
                  {user?.hasBooklet && <Badge variant="outline">Has Booklet</Badge>}
                </div>
              </div>
            </div>
          </div>

          {/* Offer & Place Details */}
          <div className="rounded-lg border p-4 space-y-3 bg-card">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Store className="h-4 w-4 text-primary" />
              Offer &amp; Outlet Details
            </h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-xs text-muted-foreground block">Offer Title</span>
                <span className="font-semibold text-base">{offer?.title || '—'}</span>
              </div>
              {offer?.description && (
                <div>
                  <span className="text-xs text-muted-foreground block">Description</span>
                  <p className="text-muted-foreground text-xs whitespace-pre-line">{offer.description}</p>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <span className="text-xs text-muted-foreground block">Offer Price</span>
                  <span className="font-medium">₹{offer?.price ?? 0}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Timing</span>
                  <span className="font-medium">{offer?.timing || '—'}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Offer Type</span>
                  <span className="font-medium capitalize">{offer?.offerType?.replace(/_/g, ' ') || '—'}</span>
                </div>
              </div>
              <div className="border-t pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-xs text-muted-foreground block">Outlet / Place</span>
                  <span className="font-semibold">{place?.name || '—'}</span>
                  {place?.address && (
                    <p className="text-xs text-muted-foreground flex items-start gap-1 mt-0.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{place.address}</span>
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <div>
                    <span className="text-xs text-muted-foreground block">City / Category</span>
                    <span className="text-xs font-medium flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                      {[place?.city?.name, place?.category?.name].filter(Boolean).join(' • ') || '—'}
                    </span>
                  </div>
                  {(booklets.length > 0 || addOns.length > 0) && (
                    <div>
                      <span className="text-xs text-muted-foreground block">
                        {detail.isBookletOrigin ? 'Linked Booklet(s)' : 'Linked Add-On(s)'}
                      </span>
                      <span className="text-xs font-medium">
                        {(detail.isBookletOrigin ? booklets : addOns)
                          .map((item) => item.title)
                          .join(', ') || '—'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              {offer?.termsAndConditions && (
                <div className="border-t pt-3">
                  <span className="text-xs text-muted-foreground block">Terms &amp; Conditions</span>
                  <p className="text-xs text-muted-foreground whitespace-pre-line mt-0.5">
                    {offer.termsAndConditions}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default function RedeemedCoupons() {
  const [originFilter, setOriginFilter] = useState('all')
  const [selectedCoupon, setSelectedCoupon] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-redeemed-coupons'],
    queryFn: () => getRedeemedCoupons(),
  })

  const allRedeemed = useMemo(() => data?.data ?? [], [data])

  const filteredByOrigin = useMemo(() => {
    if (originFilter === 'booklet') return allRedeemed.filter((c) => c.isBookletOrigin)
    if (originFilter === 'add_on') return allRedeemed.filter((c) => !c.isBookletOrigin)
    return allRedeemed
  }, [allRedeemed, originFilter])

  const paginated = usePaginatedList(filteredByOrigin, {
    searchKeys: [
      'redeemCode',
      'user.name',
      'user.phoneNumber',
      'user.email',
      'offer.title',
      'offer.place.name',
    ],
  })

  const bookletCount = useMemo(
    () => allRedeemed.filter((c) => c.isBookletOrigin).length,
    [allRedeemed]
  )
  const addOnCount = allRedeemed.length - bookletCount

  return (
    <div>
      <PageHeader
        title="Redeemed Coupons"
        description="Track every coupon redeemed by customers and search by redeem code to inspect full details"
      />

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div className="rounded-lg border bg-card p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
            <span>Total Redeemed Coupons</span>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </div>
          <div className="text-2xl font-bold">{allRedeemed.length}</div>
        </div>
        <div className="rounded-lg border bg-card p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
            <span>Booklet Redemptions</span>
            <BookOpen className="h-4 w-4 text-primary" />
          </div>
          <div className="text-2xl font-bold">{bookletCount}</div>
        </div>
        <div className="rounded-lg border bg-card p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
            <span>Add-On Redemptions</span>
            <Ticket className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold">{addOnCount}</div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center mb-4">
        <div className="flex bg-muted p-1 rounded-lg border gap-1">
          {[
            { key: 'all', label: 'All' },
            { key: 'booklet', label: 'Booklet' },
            { key: 'add_on', label: 'Add-On' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setOriginFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer ${
                originFilter === tab.key
                  ? 'bg-background shadow-xs text-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-96">
          <SearchInput
            value={paginated.search}
            onChange={paginated.setSearch}
            placeholder="Search by redeem code, user, phone, offer or place..."
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Redeem Code</TableHead>
              <TableHead>Offer &amp; Place</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Origin</TableHead>
              <TableHead>Redeemed At</TableHead>
              <TableHead className="text-right">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : allRedeemed.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-10">
                  No coupons have been redeemed yet.
                </TableCell>
              </TableRow>
            ) : paginated.pageItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-10">
                  No redeemed coupons match "{paginated.search}".
                </TableCell>
              </TableRow>
            ) : (
              paginated.pageItems.map((c) => (
                <TableRow
                  key={c.id}
                  className="cursor-pointer hover:bg-muted/40"
                  onClick={() => setSelectedCoupon(c)}
                >
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="font-mono text-xs tracking-wide">
                        {c.redeemCode || '—'}
                      </Badge>
                      {c.redeemCode && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          title="Copy redeem code"
                          onClick={(e) => {
                            e.stopPropagation()
                            copyCode(c.redeemCode)
                          }}
                        >
                          <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium max-w-64 truncate">{c.offer?.title ?? '—'}</div>
                    <div className="text-xs text-muted-foreground max-w-64 truncate">
                      {c.offer?.place?.name ?? '—'}
                      {c.offer?.place?.city?.name ? ` (${c.offer.place.city.name})` : ''}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm font-medium">{c.user?.name || '—'}</div>
                    <div className="text-xs text-muted-foreground">{c.user?.phoneNumber ?? '—'}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={c.isBookletOrigin ? 'outline' : 'secondary'}>
                      {c.isBookletOrigin ? 'Booklet' : 'Add-On'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDateTime(c.redeemedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedCoupon(c)
                      }}
                    >
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      View
                    </Button>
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

      <RedeemedCouponDetailsDialog
        coupon={selectedCoupon}
        open={!!selectedCoupon}
        onOpenChange={(v) => !v && setSelectedCoupon(null)}
      />
    </div>
  )
}
