import { motion } from 'framer-motion';
import { ClipboardList, LogOut, Package } from 'lucide-react';
import type { UserInfo } from '../types/api';

export type ActiveTab = 'inventory' | 'requisitions';

interface NavbarProps {
  user: UserInfo;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  pendingCount: number;
  onLogout: () => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function Navbar({ user, activeTab, onTabChange, pendingCount, onLogout }: NavbarProps) {
  const isAdmin = user.role === 'Admin';

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-5 sm:gap-7">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-lg font-extrabold leading-none tracking-tight text-slate-900">
                StockFlow
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Inventory &amp; Approvals
              </span>
            </div>
          </div>

          <nav className="relative flex items-center gap-1 rounded-xl bg-slate-100/90 p-1">
            {(
              [
                { id: 'inventory', label: 'Inventory', icon: Package },
                { id: 'requisitions', label: 'Requisitions', icon: ClipboardList },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  className={`relative z-10 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                    active ? 'text-indigo-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="stockflow-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-white shadow-sm ring-1 ring-slate-200/70"
                    />
                  )}
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  {id === 'requisitions' && isAdmin && pendingCount > 0 && (
                    <motion.span
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-xs font-bold text-slate-950 shadow-xs"
                    >
                      {pendingCount}
                    </motion.span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2.5 sm:flex">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                isAdmin
                  ? 'bg-indigo-100 text-indigo-700 ring-2 ring-indigo-200/60'
                  : 'bg-emerald-100 text-emerald-700 ring-2 ring-emerald-200/60'
              }`}
            >
              {getInitials(user.name)}
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-slate-900">{user.name}</span>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    isAdmin
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {user.role}
                </span>
              </div>
              <div className="text-xs text-slate-500">{user.email}</div>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 hover:border-slate-300"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
