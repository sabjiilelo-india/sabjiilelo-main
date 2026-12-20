import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bike, Check, CheckCircle2, ChevronRight, Clock, Download, Home, PackageOpen, PartyPopper, Receipt, RefreshCw, ShoppingBag, Star, ThumbsUp } from 'lucide-react';
import { CoinIcon } from '../../components/CoinIcon';
import clsx from 'clsx';
import { qk } from '@sabjiilelo/api-client';
import {
  ISSUE_TYPE_LABEL,
  ORDER_STATUS_LABEL,
  TRACKING_HEADLINE,
  TRACKING_STEPS,
  effectiveLineQty,
  formatDateLabel,
  formatEta,
  formatINR,
  formatTime12,
  trackingStepIndex,
  type IssueType,
  type OrderDetail,
} from '@sabjiilelo/shared';
import { api, openBlob } from '../../lib/api';
import { Badge, Button, Card, EmptyState, ErrorState, Field, Modal, PageLoader, Pager, Select, StatusBadge, Textarea } from '../../components/ui';
import { ImageUpload } from '../../components/ImageUpload';
import { ProduceImage } from '../../components/ProduceImage';
import { toast } from '../../components/toast';
import { payOnline } from './payment';
import { useMockPayConfirm } from './Checkout';

export function OrdersPage() {
  const [page, setPage] = useState(1);
  const q = useQuery({ queryKey: [...qk.myOrders, page], queryFn: () => api.me.orders(page) });
  if (q.isLoading) return <OrdersSkeleton />;
  if (q.error) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data?.data.length) return <EmptyState icon="/icons/truck.webp" title="No orders yet" text="Your fresh orders will show up here." action={<Link to="/"><Button>Start shopping</Button></Link>} />;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 text-xl">My orders</h1>
      <div className="space-y-3">
        {q.data.data.map((o) => (
          <Link key={o.id} to={`/orders/${o.id}`} className="card flex items-center gap-4 p-4 transition hover:border-primary/40">
            <div className="flex -space-x-3">
              {o.previewImages.length ? (
                o.previewImages.slice(0, 3).map((src) => <img key={src} src={src} alt="" className="h-12 w-12 rounded-xl border-2 border-white object-cover" />)
              ) : (
                <img src="/icons/basket.webp" alt="" className="h-12 w-12 object-contain" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">#{o.orderNo}</span>
                <StatusBadge status={o.status} />
              </div>
              <div className="mt-0.5 text-xs text-muted">
                {o.itemCount} items · {o.slotDate ? `${formatDateLabel(o.slotDate)} ${o.slotLabel ?? ''}` : ''} · {o.paymentMode === 'COD' ? 'Cash' : 'Online'}
              </div>
            </div>
            <div className="text-right">
              <div className="font-semibold">{formatINR(o.finalPayablePaise)}</div>
              <ChevronRight size={18} className="ml-auto text-muted" />
            </div>
          </Link>
        ))}
      </div>
      <Pager page={page} pageSize={q.data.pageSize} total={q.data.total} onPage={setPage} />
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <div className="mx-auto max-w-3xl" aria-busy="true">
      <div className="skeleton mb-4 h-7 w-32" />
      <div className="space-y-3">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="skeleton h-20 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

const STEP_ICON = { PLACED: Receipt, CONFIRMED: ThumbsUp, PACKED: ShoppingBag, OUT_FOR_DELIVERY: Bike, DELIVERED: Home } as const;

function Timeline({ order }: { order: OrderDetail }) {
  if (order.status === 'CANCELLED') {
    return <div className="rounded-xl bg-danger/10 p-4 text-sm text-danger">This order was cancelled{order.cancelReason ? `: ${order.cancelReason}` : ''}.</div>;
  }
  const idx = Math.max(0, trackingStepIndex(order.status));
  const finished = order.status === 'DELIVERED' || order.status === 'PARTIALLY_DELIVERED';
  const head = TRACKING_HEADLINE[order.status];
  return (
    <div>
      <div className={clsx('mb-6 flex items-center gap-3 rounded-2xl p-3.5', order.status === 'ARRIVED' ? 'bg-accent/15 ring-2 ring-accent/50' : 'bg-mint')}>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-primary">{finished ? <CheckCircle2 size={20} /> : order.status === 'ARRIVED' ? <PackageOpen size={20} /> : <Clock size={20} />}</span>
        <div>
          <div className="text-sm font-semibold text-ink">{head.title}</div>
          <div className="text-xs text-muted">{head.text}</div>
        </div>
      </div>
      <ol className="flex items-start justify-between">
        {TRACKING_STEPS.map((s, i) => {
          const done = i < idx || (finished && i === idx);
          const current = i === idx && !finished;
          const Icon = STEP_ICON[s as keyof typeof STEP_ICON];
          return (
            <li key={s} className="relative flex flex-1 flex-col items-center text-center">
              {i > 0 && <span className={clsx('absolute right-1/2 top-4 h-[3px] w-full rounded-full transition-colors', i <= idx ? 'bg-primary' : 'bg-line')} />}
              <span className="relative z-10 flex h-9 w-9 items-center justify-center">
                {current && <span className="absolute inset-0 animate-ping rounded-full bg-primary/40" />}
                <span className={clsx('relative flex h-9 w-9 items-center justify-center rounded-full border-2 transition', done || current ? 'border-primary bg-primary text-white' : 'border-line bg-white text-muted')}>
                  {done ? <Check size={18} /> : <Icon size={16} />}
                </span>
              </span>
              <span className={clsx('mt-2 text-[11px] sm:text-xs', done || current ? 'font-semibold text-primary' : 'font-medium text-muted')}>{ORDER_STATUS_LABEL[s]}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const nav = useNavigate();
  const q = useQuery({
    queryKey: qk.myOrder(id!),
    queryFn: () => api.me.order(id!),
    refetchInterval: (query) => (query.state.data && ['DELIVERED', 'PARTIALLY_DELIVERED', 'CANCELLED'].includes(query.state.data.status) ? false : query.state.data?.status === 'ARRIVED' ? 10_000 : 30_000),
  });
  const [cancelOpen, setCancelOpen] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);
  const [stars, setStars] = useState(0);
  const mockPay = useMockPayConfirm();

  const refresh = (o: OrderDetail) => qc.setQueryData(qk.myOrder(o.id), o);
  const rate = useMutation({ mutationFn: (s: number) => api.me.rate(id!, s), onSuccess: (o) => (refresh(o), toast.success('Thanks for the rating!')) });
  const reorder = useMutation({
    mutationFn: () => api.me.reorder(id!),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['me', 'cart'] });
      if (r.added === 0) toast.info('None of these items are available right now');
      else toast.success(`${r.added} item${r.added === 1 ? '' : 's'} added to cart`);
      if (r.skipped > 0 && r.added > 0) toast.info(`${r.skipped} item${r.skipped === 1 ? ' is' : 's are'} no longer available and ${r.skipped === 1 ? 'was' : 'were'} left out`);
      nav('/cart');
    },
  });

  if (q.isLoading) return <OrdersSkeleton />;
  if (q.error || !q.data) return <ErrorState error={q.error} />;
  const o = q.data;
  const effSubtotal = o.items.reduce((s, i) => s + i.pricePaise * effectiveLineQty(i), 0);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {params.get('placed') && o.status !== 'PAYMENT_PENDING' && (
        <div className="flex items-center gap-3 rounded-2xl bg-primary p-4 text-white">
          <PartyPopper size={28} />
          <div>
            <div className="font-semibold">Order placed!</div>
            <div className="text-sm text-white/85">{(() => {
                const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
                const when = !o.slotDate || o.slotDate === today ? 'today' : `on ${new Date(o.slotDate + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
                return `We'll pick it fresh and deliver it ${when} between 7 AM and 11 PM.`;
              })()}</div>
          </div>
        </div>
      )}

      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-xl">Order #{o.orderNo}</h1>
            <p className="text-sm text-muted">
              {o.slotDate && o.slot ? `${formatDateLabel(o.slotDate)}, ${formatTime12(o.slot.startTime)}–${formatTime12(o.slot.endTime)}` : ''}
            </p>
          </div>
          <StatusBadge status={o.status} />
        </div>
        {o.status === 'ARRIVED' && (
          <div role="alert" className="mt-4 flex items-start gap-3 rounded-2xl border-2 border-accent bg-accent/10 p-4">
            <PackageOpen size={28} className="mt-0.5 shrink-0 text-[#c25a14]" />
            <div className="text-sm">
              <div className="text-base font-semibold text-ink">Your delivery partner is at your door</div>
              <p className="mt-0.5 text-body">
                Open the box and check everything. Accept what is fresh, hand back what is not, or reject the whole order{o.canCancel ? ' with the Cancel button below' : ''}.
              </p>
            </div>
          </div>
        )}
        {o.eta && ['ASSIGNED', 'OUT_FOR_DELIVERY', 'PACKED', 'PACKING', 'CONFIRMED', 'PLACED'].includes(o.status) && (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <Clock size={16} className="text-primary" /> Once out for delivery, it reaches you in about <b className="text-ink">{formatEta(o.eta)}</b> ({o.eta.distanceKm} km away).
          </p>
        )}
        <div className="mt-6">
          <Timeline order={o} />
        </div>
        {o.riderName && ['ASSIGNED', 'OUT_FOR_DELIVERY', 'ARRIVED'].includes(o.status) && (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-mint px-3 py-2 text-sm">
            <img src="/icons/truck.webp" alt="" className="h-8 w-8 object-contain" /> {o.riderName} will deliver your order.
          </p>
        )}
        {o.status === 'PAYMENT_PENDING' && o.checkout && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 p-3 text-sm">
            <span>Payment pending. Complete it within 15 minutes to confirm your order.</span>
            <Button
              size="sm"
              onClick={async () => {
                try {
                  const paid = await payOnline(o.id, o.checkout!, mockPay.confirm);
                  if (paid) refresh(paid);
                } catch (e) {
                  toast.error((e as Error).message);
                }
              }}
            >
              Pay {formatINR(o.totalPaise)}
            </Button>
          </div>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 text-base">Items</h2>
        <div className="divide-y divide-line/70">
          {o.items.map((i) => {
            const eff = effectiveLineQty(i);
            return (
              <div key={i.id} className="flex items-center gap-3 py-3">
                <ProduceImage src={i.image} name={i.name} className="h-12 w-12 shrink-0 rounded-xl" emojiClass="text-2xl" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-ink">{i.name}</div>
                  <div className="text-xs text-muted">
                    {i.variantLabel} × {i.qty}
                  </div>
                  {i.packedQty != null && i.packedQty < i.qty && <Badge tone="orange">{i.qty - i.packedQty} unavailable</Badge>}
                  {i.rejectedQty > 0 && (
                    <Badge tone="red">
                      {i.rejectedQty} returned · {i.rejectReason}
                    </Badge>
                  )}
                </div>
                <div className="text-right text-sm font-semibold">
                  {formatINR(i.pricePaise * eff)}
                  {eff !== i.qty && <div className="text-xs font-normal text-muted line-through">{formatINR(i.pricePaise * i.qty)}</div>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
          <Line label="Item total" value={formatINR(effSubtotal)} />
          {o.discountPaise - o.coinDiscountPaise > 0 && <Line label={`Coupon ${o.couponCode ?? ''}`} value={`– ${formatINR(Math.min(o.discountPaise - o.coinDiscountPaise, effSubtotal))}`} />}
          {o.coinDiscountPaise > 0 && <Line label={`Sabjii Coins (${o.coinsUsed})`} value={`– ${formatINR(o.coinDiscountPaise)}`} />}
          <Line label="Delivery fee" value={o.deliveryFeePaise && effSubtotal ? formatINR(o.deliveryFeePaise) : 'FREE'} />
          {o.codFeePaise > 0 && effSubtotal > 0 && <Line label="Cash on delivery fee" value={`+ ${formatINR(o.codFeePaise)}`} />}
          <div className="flex justify-between pt-1 text-base font-semibold text-ink">
            <span>{o.paymentMode === 'COD' ? (o.codCollectedPaise != null ? 'Paid in cash' : 'To pay on delivery') : 'Paid online'}</span>
            <span>{formatINR(o.codCollectedPaise ?? o.finalPayablePaise)}</span>
          </div>
          {o.coinsEarned > 0 && (
            <p className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <CoinIcon size={18} /> You earned <b>{o.coinsEarned} Sabjii Coins</b> on this order.
            </p>
          )}
        </div>
      </Card>

      {o.refunds.length > 0 && (
        <Card className="p-5">
          <h2 className="mb-3 text-base">Refunds</h2>
          {o.refunds.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-1.5 text-sm">
              <span>
                {r.reason}
                <span className="block text-xs text-muted">{new Date(r.createdAt).toLocaleString('en-IN')}</span>
              </span>
              <span className="text-right">
                <span className="block font-semibold">{formatINR(r.amountPaise)}</span>
                <Badge tone={r.status === 'PROCESSED' ? 'green' : r.status === 'REJECTED' ? 'red' : 'yellow'}>{r.status.toLowerCase()}</Badge>
              </span>
            </div>
          ))}
        </Card>
      )}

      {o.canRate && (
        <Card className="p-5 text-center">
          <h2 className="text-base">How fresh was everything?</h2>
          <div className="mt-3 flex justify-center gap-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} onMouseEnter={() => setStars(s)} onMouseLeave={() => setStars(0)} onClick={() => rate.mutate(s)} aria-label={`${s} stars`}>
                <Star size={32} className={s <= stars ? 'fill-accent text-accent' : 'text-line'} />
              </button>
            ))}
          </div>
        </Card>
      )}
      {o.rating && (
        <p className="text-center text-sm text-muted">
          You rated this order {'★'.repeat(o.rating.stars)}
          {'☆'.repeat(5 - o.rating.stars)}
        </p>
      )}

      {o.issues.length > 0 && (
        <Card className="p-5">
          <h2 className="mb-2 text-base">Reported issues</h2>
          {o.issues.map((i) => (
            <div key={i.id} className="flex justify-between py-1 text-sm">
              <span>
                {ISSUE_TYPE_LABEL[i.type]}
                {i.itemName ? ` · ${i.itemName}` : ''}
              </span>
              <Badge tone={i.status === 'APPROVED' ? 'green' : i.status === 'REJECTED' ? 'red' : 'yellow'}>{i.status.toLowerCase()}</Badge>
            </div>
          ))}
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        {o.invoiceNo && (
          <Button variant="outline" icon={<Download size={16} />} onClick={() => openBlob(api.invoices.download(o.id), `${o.orderNo}.pdf`)}>
            Download bill
          </Button>
        )}
        {['DELIVERED', 'PARTIALLY_DELIVERED', 'CANCELLED'].includes(o.status) && (
          <Button variant="secondary" icon={<RefreshCw size={16} />} loading={reorder.isPending} onClick={() => reorder.mutate()}>
            Order again
          </Button>
        )}
        {o.canReportIssue && (
          <Button variant="outline" onClick={() => setIssueOpen(true)}>
            Report an issue
          </Button>
        )}
        {o.canCancel && (
          <Button variant="ghost" className="text-danger" onClick={() => setCancelOpen(true)}>
            Cancel order
          </Button>
        )}
      </div>

      <CancelModal open={cancelOpen} onClose={() => setCancelOpen(false)} order={o} onDone={(x) => (refresh(x), qc.invalidateQueries({ queryKey: qk.myOrders }))} />
      {issueOpen && <IssueModal onClose={() => setIssueOpen(false)} order={o} onDone={refresh} />}
      {mockPay.modal}
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted">{label}</span>
      <span>{value}</span>
    </div>
  );
}

const CANCEL_REASONS = ['Ordered by mistake', 'Need to change items', 'Will not be home', 'Found a better price', 'Other'];

function CancelModal({ open, onClose, order, onDone }: { open: boolean; onClose: () => void; order: OrderDetail; onDone: (o: OrderDetail) => void }) {
  const [reason, setReason] = useState(CANCEL_REASONS[0]!);
  const m = useMutation({
    mutationFn: () => api.me.cancel(order.id, reason),
    onSuccess: (o) => {
      onDone(o);
      onClose();
      toast.success(order.paymentStatus === 'PAID' ? 'Cancelled. Your refund has been started.' : 'Order cancelled');
    },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={['OUT_FOR_DELIVERY', 'ARRIVED'].includes(order.status) ? 'Reject this order?' : 'Cancel this order?'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Keep order
          </Button>
          <Button variant="danger" loading={m.isPending} onClick={() => m.mutate()}>
            {['OUT_FOR_DELIVERY', 'ARRIVED'].includes(order.status) ? 'Reject order' : 'Cancel order'}
          </Button>
        </>
      }
    >
      <Field label="Reason">
        <Select value={reason} onChange={(e) => setReason(e.target.value)}>
          {CANCEL_REASONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </Select>
      </Field>
      <p className="mt-3 rounded-xl bg-mint px-3 py-2 text-sm text-primary">
        <b>Open-box delivery:</b> you can cancel for free any time until the delivery partner hands the order over.
        {['OUT_FOR_DELIVERY', 'ARRIVED'].includes(order.status) && ' Our partner will take the order back.'}
      </p>
      {order.paymentStatus === 'PAID' && <p className="mt-3 text-sm text-muted">The full amount goes back to your original payment method.</p>}
      {order.coinsUsed > 0 && <p className="mt-2 text-sm text-muted">The {order.coinsUsed} Sabjii Coins you used come back to your balance.</p>}
    </Modal>
  );
}

function IssueModal({ onClose, order, onDone }: { onClose: () => void; order: OrderDetail; onDone: (o: OrderDetail) => void }) {
  const [orderItemId, setItem] = useState(order.items[0]?.id ?? '');
  const [type, setType] = useState<IssueType>('QUALITY');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const m = useMutation({
    mutationFn: () => api.me.reportIssue(order.id, { orderItemId: orderItemId || undefined, type, description: description || undefined, photoUrl: photos[0] }),
    onSuccess: (o) => {
      onDone(o);
      onClose();
      toast.success("Thanks — we'll review it within a day.");
    },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <Modal
      open
      onClose={onClose}
      title="Report an issue"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button loading={m.isPending} onClick={() => m.mutate()}>
            Submit
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Item">
          <Select value={orderItemId} onChange={(e) => setItem(e.target.value)}>
            {order.items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name} · {i.variantLabel}
              </option>
            ))}
            <option value="">Whole order</option>
          </Select>
        </Field>
        <Field label="What went wrong?">
          <Select value={type} onChange={(e) => setType(e.target.value as IssueType)}>
            {Object.entries(ISSUE_TYPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Details (optional)">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="Photo (optional)">
          <ImageUpload folder="issues" value={photos} onChange={setPhotos} />
        </Field>
      </div>
    </Modal>
  );
}
