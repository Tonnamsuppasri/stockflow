import { useMemo, useState } from 'react';
import { Check, Download, X } from 'lucide-react';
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

function statusBadgeClass(status: RequisitionStatus): string {
  switch (status) {
    case 'Approved':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Rejected':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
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
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                filter === status
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {isAdmin && (
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition"
          >
            <Download className="w-4 h-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        )}
      </div>

      {error && (
        <div className="mx-5 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 flex items-center justify-between gap-2">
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
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
            <tr>
              <th className="px-5 py-3 font-semibold">Item</th>
              <th className="px-5 py-3 font-semibold text-right">Qty</th>
              <th className="px-5 py-3 font-semibold">Requested By</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold">Note</th>
              <th className="px-5 py-3 font-semibold">Date</th>
              <th className="px-5 py-3 font-semibold">Reviewed By</th>
              {isAdmin && <th className="px-5 py-3 font-semibold text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 8 : 7} className="px-5 py-12 text-center text-slate-500">
                  No requisitions found.
                </td>
              </tr>
            ) : (
              filtered.map((req) => (
                <tr key={req.id} className="hover:bg-slate-50/70 transition">
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-slate-900">{req.itemName}</div>
                    <div className="font-mono text-xs text-slate-500">{req.itemSku}</div>
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                    {req.quantity}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap text-slate-700">
                    {req.requestedByName}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(req.status)}`}
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 max-w-xs">
                    {req.note || <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-500">
                    {formatDate(req.createdAt)}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                    {req.approvedByName || <span className="text-slate-300">—</span>}
                  </td>
                  {isAdmin && (
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {req.status === 'Pending' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => {
                              setReviewing({ req, action: 'approve' });
                              setReviewNote('');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => {
                              setReviewing({ req, action: 'reject' });
                              setReviewNote('');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="block text-right text-xs text-slate-400">Reviewed</span>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {reviewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                {reviewing.action === 'approve' ? 'Approve Requisition' : 'Reject Requisition'}
              </h3>
              <button
                type="button"
                onClick={() => setReviewing(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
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
                  className="block text-sm font-medium text-slate-700 mb-1"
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
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setReviewing(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyId === reviewing.req.id}
                  onClick={handleConfirmReview}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 transition ${
                    reviewing.action === 'approve'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {busyId === reviewing.req.id
                    ? 'Processing...'
                    : reviewing.action === 'approve'
                      ? 'Confirm Approve'
                      : 'Confirm Reject'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
