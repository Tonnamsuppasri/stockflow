import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Download, Loader2, X } from 'lucide-react';
import type { Requisition, RequisitionStatus } from '../types/api';

interface RequisitionsTabProps {
  requisitions: Requisition[];
  isAdmin: boolean;
  onApprove: (id: string, note?: string) => Promise<void>;
  onReject: (id: string, note?: string) => Promise<void>;
  onExportCsv: () => Promise<void>;
}

const STATUS_FILTERS: Array<RequisitionStatus | 'All'> = [
  'All',
  'Pending',
  'Approved',
  'Rejected',
];

function statusStyle(status: RequisitionStatus): { badge: string; dot: string } {
  switch (status) {
    case 'Approved':
      return {
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
      };
    case 'Rejected':
      return {
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
        dot: 'bg-rose-500',
      };
    default:
      return {
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        dot: 'bg-amber-500',
      };
  }
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function RequisitionsTab({
  requisitions,
  isAdmin,
  onApprove,
  onReject,
  onExportCsv,
}: RequisitionsTabProps) {
  const [filter, setFilter] = useState<RequisitionStatus | 'All'>('All');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reviewing, setReviewing] = useState<{
    req: Requisition;
    action: 'approve' | 'reject';
  } | null>(null);
  const [reviewNote, setReviewNote] = useState('');

  const filtered = useMemo(() => {
    if (filter === 'All') return requisitions;
    return requisitions.filter((r) => r.status === filter);
  }, [requisitions, filter]);

  const handleConfirmReview = async () => {
    if (!reviewing) return;
    setError(null);
    setBusyId(reviewing.req.id);
    try {
      if (reviewing.action === 'approve') {
        await onApprove(reviewing.req.id, reviewNote);
      } else {
        await onReject(reviewing.req.id, reviewNote);
      }
      setReviewing(null);
      setReviewNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExport = async () => {
    setError(null);
    setExporting(true);
    try {
      await onExportCsv();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export CSV.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="relative flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 w-fit">
          {STATUS_FILTERS.map((status) => {
            const active = filter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`relative z-10 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                  active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="stockflow-req-filter"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 shadow-sm"
                  />
                )}
                {status}
              </button>
            );
          })}
        </div>

        {isAdmin && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            disabled={exporting}
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 hover:border-slate-300 disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {exporting ? 'Exporting...' : 'Export CSV'}
          </motion.button>
        )}
      </div>

      {error && (
        <div className="mx-5 mt-4 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs font-semibold underline hover:text-rose-900"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3.5">Item</th>
              <th className="px-5 py-3.5 text-right">Qty</th>
              <th className="px-5 py-3.5">Requested By</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Note</th>
              <th className="px-5 py-3.5">Date</th>
              <th className="px-5 py-3.5">Reviewed By</th>
              {isAdmin && <th className="px-5 py-3.5 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 8 : 7} className="px-5 py-14 text-center text-slate-500">
                  No requisitions found.
                </td>
              </tr>
            ) : (
              filtered.map((req, idx) => {
                const st = statusStyle(req.status);
                return (
                  <motion.tr
                    key={req.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.2) }}
                    className="transition-colors hover:bg-indigo-50/35"
                  >
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{req.itemName}</div>
                      <div className="font-mono text-xs text-slate-500">{req.itemSku}</div>
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold tabular-nums text-slate-900">
                      {req.quantity}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-700">
                      {req.requestedByName}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.badge}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                        {req.status}
                      </span>
                    </td>
                    <td className="max-w-xs px-5 py-3.5 text-slate-600">
                      {req.note || <span className="text-slate-300">—</span>}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                      {formatDate(req.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {req.approvedByName || <span className="text-slate-300">—</span>}
                    </td>
                    {isAdmin && (
                      <td className="whitespace-nowrap px-5 py-3.5">
                        {req.status === 'Pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.94 }}
                              disabled={busyId === req.id}
                              onClick={() => {
                                setReviewing({ req, action: 'approve' });
                                setReviewNote('');
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-500 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </motion.button>
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.94 }}
                              disabled={busyId === req.id}
                              onClick={() => {
                                setReviewing({ req, action: 'reject' });
                                setReviewNote('');
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </motion.button>
                          </div>
                        ) : (
                          <span className="block text-right text-xs font-medium text-slate-400">
                            Reviewed
                          </span>
                        )}
                      </td>
                    )}
                  </motion.tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {reviewing && (
          <motion.div
            key="review-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setReviewing(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4">
                <h3 className="text-lg font-bold text-slate-900">
                  {reviewing.action === 'approve' ? 'Approve Requisition' : 'Reject Requisition'}
                </h3>
                <button
                  type="button"
                  onClick={() => setReviewing(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-4 p-6">
                <p className="text-sm text-slate-600">
                  {reviewing.action === 'approve' ? (
                    <>
                      Approve{' '}
                      <strong className="text-slate-900">
                        {reviewing.req.quantity} × {reviewing.req.itemName}
                      </strong>{' '}
                      for {reviewing.req.requestedByName}? Stock will be deducted immediately.
                    </>
                  ) : (
                    <>
                      Reject request for{' '}
                      <strong className="text-slate-900">
                        {reviewing.req.quantity} × {reviewing.req.itemName}
                      </strong>{' '}
                      from {reviewing.req.requestedByName}?
                    </>
                  )}
                </p>

                <div>
                  <label
                    htmlFor="review-note"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Admin Note (Optional)
                  </label>
                  <textarea
                    id="review-note"
                    rows={3}
                    maxLength={500}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Optional comment..."
                    className="w-full resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm transition focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setReviewing(null)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    disabled={busyId === reviewing.req.id}
                    onClick={handleConfirmReview}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm transition disabled:opacity-60 ${
                      reviewing.action === 'approve'
                        ? 'bg-emerald-600 hover:bg-emerald-500'
                        : 'bg-rose-600 hover:bg-rose-500'
                    }`}
                  >
                    {busyId === reviewing.req.id && <Loader2 className="h-4 w-4 animate-spin" />}
                    {busyId === reviewing.req.id
                      ? 'Processing...'
                      : reviewing.action === 'approve'
                        ? 'Confirm Approve'
                        : 'Confirm Reject'}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
