import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { InventoryTab } from './components/InventoryTab';
import { Navbar, type ActiveTab } from './components/Navbar';
import { RequisitionsTab } from './components/RequisitionsTab';
import { AuthProvider, useAuth } from './context/AuthContext';
import { itemsApi, requisitionsApi } from './lib/api';
import { LoginPage } from './pages/LoginPage';
import type { CreateItemPayload, Item, Requisition } from './types/api';

function Dashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('inventory');
  const [items, setItems] = useState<Item[]>([]);
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const isAdmin = user?.role === 'Admin';

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3500);
  }, []);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [itemsData, reqData] = await Promise.all([
        itemsApi.getAll(),
        requisitionsApi.getAll(),
      ]);
      setItems(itemsData);
      setRequisitions(reqData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const kpis = useMemo(() => {
    const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
    const lowStockCount = items.filter((item) => item.isLowStock).length;
    const pendingCount = requisitions.filter((r) => r.status === 'Pending').length;
    const healthyPct =
      items.length > 0 ? Math.round(((items.length - lowStockCount) / items.length) * 100) : 100;
    return { totalItems: items.length, totalUnits, lowStockCount, pendingCount, healthyPct };
  }, [items, requisitions]);

  const handleCreateItem = async (payload: CreateItemPayload) => {
    await itemsApi.create(payload);
    await loadData();
    showToast(`Added item ${payload.sku}.`);
  };

  const handleUpdateItem = async (id: string, payload: CreateItemPayload) => {
    await itemsApi.update(id, payload);
    await loadData();
    showToast(`Updated item ${payload.sku}.`);
  };

  const handleDeleteItem = async (id: string) => {
    await itemsApi.remove(id);
    await loadData();
    showToast('Item deleted.');
  };

  const handleRequestStock = async (itemId: string, quantity: number, note?: string) => {
    await requisitionsApi.create({ itemId, quantity, note });
    await loadData();
    showToast('Requisition submitted for approval.');
  };

  const handleApprove = async (id: string, note?: string) => {
    await requisitionsApi.approve(id, note);
    await loadData();
    showToast('Requisition approved and stock deducted.');
  };

  const handleReject = async (id: string, note?: string) => {
    await requisitionsApi.reject(id, note);
    await loadData();
    showToast('Requisition rejected.');
  };

  const handleExportCsv = async () => {
    await requisitionsApi.exportCsv();
    showToast('Downloaded requisitions.csv.');
  };

  if (!user) return null;

  const kpiCards = [
    {
      label: 'Total Items',
      value: kpis.totalItems,
      icon: Boxes,
      iconWrap: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
      valueClass: 'text-slate-900',
    },
    {
      label: 'Total Units',
      value: kpis.totalUnits,
      icon: Layers,
      iconWrap: 'bg-sky-50 text-sky-600 ring-sky-100',
      valueClass: 'text-slate-900',
    },
    {
      label: 'Low Stock',
      value: kpis.lowStockCount,
      icon: AlertTriangle,
      iconWrap: 'bg-rose-50 text-rose-600 ring-rose-100',
      valueClass: kpis.lowStockCount > 0 ? 'text-rose-600' : 'text-slate-900',
    },
    {
      label: 'Pending',
      value: kpis.pendingCount,
      icon: Clock,
      iconWrap: 'bg-amber-50 text-amber-600 ring-amber-100',
      valueClass: kpis.pendingCount > 0 ? 'text-amber-600' : 'text-slate-900',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 bg-dot-grid">
      <Navbar
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        pendingCount={kpis.pendingCount}
        onLogout={logout}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"
        >
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {activeTab === 'inventory' ? 'Inventory Overview' : 'Requisition Requests'}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {isAdmin
                ? 'Manage stock levels, review requests, and export reports.'
                : 'Browse available items, submit requests, and track approval status.'}
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              setLoading(true);
              void loadData();
            }}
            className="inline-flex items-center justify-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 sm:self-auto"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </motion.button>
        </motion.div>

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpiCards.map(({ label, value, icon: Icon, iconWrap, valueClass }, idx) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: idx * 0.05 }}
              whileHover={{ y: -3 }}
              className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {label}
                </span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-xl ring-1 ${iconWrap}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className={`mt-3 text-3xl font-extrabold tabular-nums ${valueClass}`}>
                {value}
              </div>
            </motion.div>
          ))}
        </section>

        {/* Visual Stock Health Summary */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="rounded-2xl border border-slate-200/90 bg-white px-5 py-3.5 shadow-xs"
        >
          <div className="mb-2 flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-600">Inventory Health</span>
            <span className="tabular-nums text-emerald-600">{kpis.healthyPct}% In Stock</span>
          </div>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-rose-100">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${kpis.healthyPct}%` }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
            />
          </div>
        </motion.section>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-16 text-slate-500 shadow-sm">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Loading data...
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {activeTab === 'inventory' ? (
                <InventoryTab
                  items={items}
                  isAdmin={isAdmin}
                  onCreateItem={handleCreateItem}
                  onUpdateItem={handleUpdateItem}
                  onDeleteItem={handleDeleteItem}
                  onRequestStock={handleRequestStock}
                />
              ) : (
                <RequisitionsTab
                  requisitions={requisitions}
                  isAdmin={isAdmin}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  onExportCsv={handleExportCsv}
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/95 px-4 py-3 text-sm font-medium text-white shadow-xl backdrop-blur-md"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AppContent() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-slate-50 text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span className="text-sm font-medium">Checking session...</span>
      </div>
    );
  }

  return user ? <Dashboard /> : <LoginPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
