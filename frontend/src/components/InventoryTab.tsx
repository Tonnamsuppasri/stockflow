import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { CreateItemPayload, Item } from '../types/api';
import { ItemModal } from './ItemModal';
import { RequestModal } from './RequestModal';

interface InventoryTabProps {
  items: Item[];
  isAdmin: boolean;
  onCreateItem: (payload: CreateItemPayload) => Promise<void>;
  onUpdateItem: (id: string, payload: CreateItemPayload) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onRequestStock: (itemId: string, quantity: number, note?: string) => Promise<void>;
}

function getStockBarWidth(item: Item): number {
  const reference = Math.max(item.minStock * 3, item.quantity, 1);
  return Math.min(100, Math.max(6, Math.round((item.quantity / reference) * 100)));
}

export function InventoryTab({
  items,
  isAdmin,
  onCreateItem,
  onUpdateItem,
  onDeleteItem,
  onRequestStock,
}: InventoryTabProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [requestingItem, setRequestingItem] = useState<Item | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const categories = useMemo(() => {
    const unique = new Set(items.map((item) => item.category));
    return ['All', ...Array.from(unique).sort()];
  }, [items]);

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      if (term && !item.sku.toLowerCase().includes(term) && !item.name.toLowerCase().includes(term)) {
        return false;
      }
      if (category !== 'All' && item.category !== category) {
        return false;
      }
      if (lowStockOnly && !item.isLowStock) {
        return false;
      }
      return true;
    });
  }, [items, search, category, lowStockOnly]);

  const handleDelete = async (item: Item) => {
    const confirmed = window.confirm(`Delete "${item.name}" (${item.sku})?`);
    if (!confirmed) return;

    setActionError(null);
    try {
      await onDeleteItem(item.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete item.');
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-4 sm:p-5 lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU or item name..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-sm transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-700 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setLowStockOnly((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition ${
              lowStockOnly
                ? 'border-rose-300 bg-rose-50 text-rose-700 shadow-xs'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Low Stock Only
          </button>
        </div>

        {isAdmin && (
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setEditingItem(null);
              setItemModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-violet-500"
          >
            <Plus className="h-4 w-4" />
            Add Item
          </motion.button>
        )}
      </div>

      {actionError && (
        <div className="mx-5 mt-4 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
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
              <th className="px-5 py-3.5">SKU</th>
              <th className="px-5 py-3.5">Name</th>
              <th className="px-5 py-3.5">Category</th>
              <th className="px-5 py-3.5">Stock Level</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-14 text-center text-slate-500">
                  No inventory items match your filters.
                </td>
              </tr>
            ) : (
              filteredItems.map((item, idx) => (
                <motion.tr
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.2) }}
                  className="group transition-colors hover:bg-indigo-50/35"
                >
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      {item.sku}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-slate-900">{item.name}</td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span className="inline-flex items-center rounded-lg bg-slate-100/90 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                      {item.category}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${getStockBarWidth(item)}%` }}
                          transition={{ duration: 0.5, ease: 'easeOut' }}
                          className={`h-full rounded-full ${
                            item.isLowStock
                              ? 'bg-gradient-to-r from-rose-500 to-orange-400'
                              : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          }`}
                        />
                      </div>
                      <span className="tabular-nums text-xs">
                        <strong
                          className={
                            item.isLowStock ? 'text-rose-600 text-sm' : 'text-slate-900 text-sm'
                          }
                        >
                          {item.quantity}
                        </strong>
                        <span className="text-slate-400"> / {item.minStock}</span>
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    {item.isLowStock ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                        <AlertTriangle className="h-3 w-3" />
                        Low Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        In Stock
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        disabled={item.quantity === 0}
                        onClick={() => setRequestingItem(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ClipboardPlus className="h-3.5 w-3.5" />
                        Request
                      </motion.button>

                      {isAdmin && (
                        <>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            onClick={() => {
                              setEditingItem(item);
                              setItemModalOpen(true);
                            }}
                            title="Edit item"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </motion.button>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            onClick={() => handleDelete(item)}
                            title="Delete item"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </motion.button>
                        </>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {itemModalOpen && (
          <ItemModal
            key="item-modal"
            item={editingItem}
            onClose={() => {
              setItemModalOpen(false);
              setEditingItem(null);
            }}
            onSubmit={(payload) =>
              editingItem ? onUpdateItem(editingItem.id, payload) : onCreateItem(payload)
            }
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {requestingItem && (
          <RequestModal
            key="request-modal"
            item={requestingItem}
            onClose={() => setRequestingItem(null)}
            onSubmit={onRequestStock}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
