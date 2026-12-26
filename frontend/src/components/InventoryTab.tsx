import { useMemo, useState } from 'react';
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
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU or item name..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 select-none cursor-pointer">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Low Stock Only
          </label>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setItemModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
          >
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        )}
      </div>

      {actionError && (
        <div className="mx-5 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 flex items-center justify-between gap-2">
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
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
            <tr>
              <th className="px-5 py-3 font-semibold">SKU</th>
              <th className="px-5 py-3 font-semibold">Name</th>
              <th className="px-5 py-3 font-semibold">Category</th>
              <th className="px-5 py-3 font-semibold text-right">Stock / Min</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                  No inventory items match your filters.
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition">
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                    {item.sku}
                  </td>
                  <td className="px-5 py-3.5 font-medium text-slate-900">{item.name}</td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {item.category}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap tabular-nums">
                    <span
                      className={`font-semibold ${
                        item.isLowStock ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {item.quantity}
                    </span>
                    <span className="text-slate-400"> / {item.minStock}</span>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    {item.isLowStock ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 border border-rose-200">
                        <AlertTriangle className="w-3 h-3" />
                        Low Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        In Stock
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={item.quantity === 0}
                        onClick={() => setRequestingItem(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                      >
                        <ClipboardPlus className="w-3.5 h-3.5" />
                        Request
                      </button>

                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItem(item);
                              setItemModalOpen(true);
                            }}
                            title="Edit item"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            title="Delete item"
                            className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {itemModalOpen && (
        <ItemModal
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

      {requestingItem && (
        <RequestModal
          item={requestingItem}
          onClose={() => setRequestingItem(null)}
          onSubmit={onRequestStock}
        />
      )}
    </div>
  );
}
