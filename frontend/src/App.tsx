import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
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
    return { totalItems: items.length, totalUnits, lowStockCount, pendingCount };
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

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        pendingCount={kpis.pendingCount}
        onLogout={logout}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {activeTab === 'inventory' ? 'Inventory Overview' : 'Requisition Requests'}
            </h1>
            <p className="text-sm text-slate-500">
              {isAdmin
                ? 'Manage stock levels, review requests, and export reports.'
                : 'Browse available items, submit requests, and track approval status.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadData();
            }}
            className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Items
              </span>
              <Boxes className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2 tabular-nums">
              {kpis.totalItems}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Units
              </span>
              <Layers className="w-4 h-4 text-sky-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2 tabular-nums">
              {kpis.totalUnits}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Low Stock
              </span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <div
              className={`text-2xl sm:text-3xl font-bold mt-2 tabular-nums ${
                kpis.lowStockCount > 0 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {kpis.lowStockCount}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pending
              </span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div
              className={`text-2xl sm:text-3xl font-bold mt-2 tabular-nums ${
                kpis.pendingCount > 0 ? 'text-amber-600' : 'text-slate-900'
              }`}
            >
              {kpis.pendingCount}
            </div>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-16 flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading data...
          </div>
        ) : activeTab === 'inventory' ? (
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
      </main>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 text-white px-4 py-3 text-sm font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

function AppContent() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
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
