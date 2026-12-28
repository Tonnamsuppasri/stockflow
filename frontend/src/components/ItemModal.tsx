import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Loader2, X } from 'lucide-react';
import type { CreateItemPayload, Item } from '../types/api';

interface ItemModalProps {
  item: Item | null;
  onClose: () => void;
  onSubmit: (payload: CreateItemPayload) => Promise<void>;
}

export function ItemModal({ item, onClose, onSubmit }: ItemModalProps) {
  const [sku, setSku] = useState(item?.sku ?? '');
  const [name, setName] = useState(item?.name ?? '');
  const [category, setCategory] = useState(item?.category ?? '');
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 0));
  const [minStock, setMinStock] = useState(String(item?.minStock ?? 5));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEditing = item !== null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await onSubmit({
        sku: sku.trim(),
        name: name.trim(),
        category: category.trim(),
        quantity: Number(quantity),
        minStock: Number(minStock),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save item.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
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
          <h2 className="text-lg font-bold text-slate-900">
            {isEditing ? 'Edit Item' : 'Add New Item'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="item-sku" className="mb-1 block text-sm font-medium text-slate-700">
                SKU
              </label>
              <input
                id="item-sku"
                type="text"
                required
                maxLength={50}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="IT-004"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm transition focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
              />
            </div>

            <div>
              <label
                htmlFor="item-category"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Category
              </label>
              <input
                id="item-category"
                type="text"
                required
                maxLength={80}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="IT Equipment"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm transition focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="item-name" className="mb-1 block text-sm font-medium text-slate-700">
              Item Name
            </label>
            <input
              id="item-name"
              type="text"
              required
              maxLength={150}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="27-inch Monitor"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm transition focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="item-quantity"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Quantity
              </label>
              <input
                id="item-quantity"
                type="number"
                min={0}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm transition focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
              />
            </div>

            <div>
              <label
                htmlFor="item-min-stock"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Min Stock Alert
              </label>
              <input
                id="item-min-stock"
                type="number"
                min={0}
                required
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm transition focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <motion.button
              type="submit"
              disabled={submitting}
              whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Item'}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
