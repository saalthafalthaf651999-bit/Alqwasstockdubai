/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { useERP } from '../context/ERPContext';
import { 
  Landmark, Calendar, FileText, ArrowRight, ShieldCheck, 
  AlertTriangle, TrendingUp, ShoppingBag, DollarSign, Activity, Package
} from 'lucide-react';

interface DashboardProps {
  onNavigate: (tab: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { 
    expenses, 
    purchases,
    branches,
    sales,
    products,
    imeis
  } = useERP();

  // Date constants
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Today's Sales Amount (calculated from completed sales invoices)
  const todaySalesVal = useMemo(() => {
    return (sales || [])
      .filter(s => s.date.split('T')[0] === todayStr)
      .reduce((sum, s) => sum + s.finalAmount, 0);
  }, [sales, todayStr]);

  // 2. Total Sales Amount (calculated from completed sales invoices)
  const totalSalesVal = useMemo(() => {
    return (sales || []).reduce((sum, s) => sum + s.finalAmount, 0);
  }, [sales]);

  // 3. Today's Expense (displays ONLY manually created expenses from the Expense module)
  const todayExpenseVal = useMemo(() => {
    return (expenses || [])
      .filter(e => e.date.split('T')[0] === todayStr)
      .reduce((sum, e) => sum + e.amount, 0);
  }, [expenses, todayStr]);

  // 4. Total Expense (displays ONLY manually created expenses from the Expense module. Purchases NOT included!)
  const totalExpenseVal = useMemo(() => {
    return (expenses || []).reduce((sum, e) => sum + e.amount, 0);
  }, [expenses]);

  // 5. Total Purchase Amount (all tracked inwards purchases)
  const totalPurchaseVal = useMemo(() => {
    return (purchases || []).reduce((sum, p) => sum + p.totalAmount, 0);
  }, [purchases]);

  // Low Stock evaluation list
  const lowStockProducts = useMemo(() => {
    return (products || []).map((p) => {
      const currentStock = (imeis || []).filter(
        (i) => i.productId === p.id && i.status === 'In Stock'
      ).length;
      const minLevel = p.minStock !== undefined ? p.minStock : 2; // Default to 2 if not configured
      return {
        ...p,
        currentStock,
        minLevel,
      };
    }).filter(p => p.currentStock <= p.minLevel);
  }, [products, imeis]);

  const lowStockCount = lowStockProducts.length;

  // Recent Expenses (Newest first, max 5 entries)
  const recentExpensesList = useMemo(() => {
    const combined = [...(expenses || [])];
    return combined
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [expenses]);

  return (
    <div className="space-y-8 pb-12 font-sans" id="showroom-dashboard-root">
      
      {/* Top Welcome Title block */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-white/5 pb-5 animate-fadeIn">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight uppercase flex items-center gap-2">
            <span>SHOWROOM ANALYTICS</span>
            <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
          </h1>
          <p className="text-xs text-white/50 font-medium mt-0.5">
            Real-time branch intelligence & secure TRN billing terminal
          </p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs font-bold leading-none uppercase">
          <ShieldCheck size={14} />
          <span>Security Level Overrides: Active</span>
        </div>
      </div>

      {/* Clean KPI display cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="clean-dashboard-kpi-grid">
        
        {/* Today's Sales Card */}
        <div className="bg-gradient-to-br from-[#111622]/90 to-[#0A0D12] border border-white/10 p-6 rounded-3xl relative overflow-hidden group shadow-2xl animate-fadeIn">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition duration-500"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Today's Sales (مبيعات اليوم)</p>
              <div className="flex items-baseline gap-1 mt-3">
                <span className="text-4xl font-black text-emerald-400 tracking-tight font-mono">
                  {todaySalesVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-xs text-emerald-500 font-bold uppercase font-mono">AED</span>
              </div>
              <p className="text-xs text-slate-500 mt-2 font-medium">Billing / invoices completed on current date</p>
            </div>
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-400 shadow-lg">
              <TrendingUp size={24} />
            </div>
          </div>
        </div>

        {/* Total Sales Card */}
        <div className="bg-gradient-to-br from-[#111622]/90 to-[#0A0D12] border border-white/10 p-6 rounded-3xl relative overflow-hidden group shadow-2xl animate-fadeIn">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition duration-500"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Total Sales Amount (إجمالي المبيعات)</p>
              <div className="flex items-baseline gap-1 mt-3">
                <span className="text-4xl font-black text-white tracking-tight font-mono">
                  {totalSalesVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-xs text-emerald-500 font-bold uppercase font-mono">AED</span>
              </div>
              <p className="text-xs text-slate-500 mt-2 font-medium">Accumulated invoice collections</p>
            </div>
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-white shadow-lg">
              <ShoppingBag size={24} />
            </div>
          </div>
        </div>

        {/* Total Expense Card */}
        <div className="bg-gradient-to-br from-[#111622]/90 to-[#0A0D12] border border-white/10 p-6 rounded-3xl relative overflow-hidden group shadow-2xl animate-fadeIn">
          <div className="absolute top-0 right-0 w-32 h-32 bg-red-600/5 rounded-full blur-2xl group-hover:bg-red-600/10 transition duration-500"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono font-bold text-red-400">Total Expense (إجمالي المصاريف)</p>
              <div className="flex items-baseline gap-1 mt-3">
                <span className="text-4xl font-black text-red-400 tracking-tight font-mono">
                  {totalExpenseVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-xs text-red-500 font-bold uppercase font-mono">AED</span>
              </div>
              <p className="text-xs text-slate-500 mt-2 font-medium">Manually logged operational showroom outlays</p>
            </div>
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 shadow-lg">
              <Landmark size={24} />
            </div>
          </div>
        </div>

        {/* Today's Expense Card */}
        <div className="bg-gradient-to-br from-[#111622]/90 to-[#0A0D12] border border-white/10 p-6 rounded-3xl relative overflow-hidden group shadow-2xl animate-fadeIn">
          <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 rounded-full blur-2xl group-hover:bg-yellow-500/10 transition duration-500"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Today's Expense (مصاريف اليوم)</p>
              <div className="flex items-baseline gap-1 mt-3">
                <span className="text-4xl font-black text-yellow-400 tracking-tight font-mono">
                  {todayExpenseVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-xs text-yellow-500 font-bold uppercase font-mono">AED</span>
              </div>
              <p className="text-xs text-slate-500 mt-2 font-medium">Showroom overhead outlays recorded today</p>
            </div>
            <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-2xl text-yellow-400 shadow-lg">
              <Calendar size={24} />
            </div>
          </div>
        </div>

        {/* Total Purchase Amount Card */}
        <div className="bg-gradient-to-br from-[#111622]/90 to-[#0A0D12] border border-white/10 p-6 rounded-3xl relative overflow-hidden group shadow-2xl animate-fadeIn">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 rounded-full blur-2xl group-hover:bg-blue-600/10 transition duration-500"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Total Purchase (إجمالي المشتريات)</p>
              <div className="flex items-baseline gap-1 mt-3">
                <span className="text-4xl font-black text-white tracking-tight font-mono">
                  {totalPurchaseVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-xs text-blue-500 font-bold uppercase font-mono">AED</span>
              </div>
              <p className="text-xs text-slate-500 mt-2 font-medium">Inward wholesale dockets tracking value</p>
            </div>
            <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-2xl text-blue-400 shadow-lg">
              <DollarSign size={24} />
            </div>
          </div>
        </div>

        {/* Low Stock Alert Card */}
        <div className="bg-gradient-to-br from-[#111622]/90 to-[#0A0D12] border border-white/10 p-6 rounded-3xl relative overflow-hidden group shadow-2xl animate-fadeIn">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition duration-500"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono font-bold text-amber-500">Low Stock Alert (المخزون المنخفض)</p>
              <div className="flex items-baseline gap-1 mt-3">
                <span className={`text-4xl font-black tracking-tight font-mono ${lowStockCount > 0 ? 'text-amber-500 animate-pulse' : 'text-slate-300'}`}>
                  {lowStockCount}
                </span>
                <span className="text-xs text-slate-500 font-bold uppercase font-mono ml-1.5">Products</span>
              </div>
              <p className="text-xs text-slate-500 mt-2 font-medium">Models matching/below minimum stock criteria</p>
            </div>
            <div className={`p-3 border rounded-2xl shadow-lg ${lowStockCount > 0 ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : 'bg-slate-800/40 border-slate-705 text-slate-400'}`}>
              <AlertTriangle size={24} />
            </div>
          </div>
        </div>

      </div>

      {/* Grid: Low Stock & Recent Expenses */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        
        {/* Left Bento: Low Stock Products alert list */}
        <div className="bg-slate-900/10 border border-white/10 rounded-3xl p-6 shadow-xl animate-fadeIn" id="showroom-low-stock-bento">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-4 mb-4">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle size={16} className="text-amber-500 animate-pulse" />
                <span>Low Stock Warning Board (تحذير قلة المخزون)</span>
              </h3>
              <p className="text-xs text-white/40 mt-0.5">Products requiring inwards replenishment dockets</p>
            </div>
            
            <button
              onClick={() => onNavigate('stock')}
              className="flex items-center gap-1 text-xs font-bold text-amber-500 hover:text-amber-400 transition-colors uppercase cursor-pointer"
            >
              <span>Monitor Desk</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead>
                <tr className="bg-slate-900/60 border-b border-slate-800 text-slate-400 text-[10px] font-bold uppercase select-none">
                  <th className="p-3">Model Specifications</th>
                  <th className="p-3">Category</th>
                  <th className="p-3 text-center">In Stock</th>
                  <th className="p-3 text-center">Min Level</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {lowStockProducts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500 font-bold font-mono uppercase">
                      ✓ All showroom models are well-supplied.
                    </td>
                  </tr>
                ) : (
                  lowStockProducts.map((p) => {
                    const critical = p.currentStock === 0;
                    return (
                      <tr key={p.id} className="hover:bg-white/5 transition-colors duration-150">
                        <td className="p-3">
                          <span className="font-extrabold text-white block">{p.name}</span>
                          <span className="text-[10px] text-slate-500 block">Spec: {p.ramRom} | Color: {p.color}</span>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 bg-slate-850 border border-slate-800 rounded text-[9px] text-slate-300">
                            {p.brand} • {p.category}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black font-mono ${
                            critical 
                              ? 'bg-red-500/10 text-red-500 border border-red-500/20' 
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}>
                            {p.currentStock} Units List
                          </span>
                        </td>
                        <td className="p-3 text-center font-bold font-mono text-slate-400">
                          {p.minLevel} units
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => onNavigate('purchases')}
                            className="bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/20 hover:border-red-600 px-2 py-1 rounded text-[10px] font-extrabold uppercase transition-all"
                          >
                            Replenish
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Bento: Recent Expenses */}
        <div className="bg-slate-900/10 border border-white/10 rounded-3xl p-6 shadow-xl animate-fadeIn" id="recent-expenses-panel">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-4 mb-4">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <FileText size={16} className="text-red-500" />
                <span>Recent Showroom Expenses (المصاريف الأخيرة)</span>
              </h3>
              <p className="text-xs text-white/40 mt-0.5">Most recently logged operational outgoes</p>
            </div>
            
            <button
              onClick={() => onNavigate('expenses')}
              className="flex items-center gap-1 text-xs font-bold text-red-400 hover:text-red-300 transition-colors uppercase cursor-pointer"
            >
              <span>Manage Ledger</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead>
                <tr className="bg-slate-900/60 border-b border-slate-800 text-slate-400 text-[10px] font-bold uppercase select-none">
                  <th className="p-3">Receipt Ref</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Description</th>
                  <th className="p-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {recentExpensesList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500 font-bold font-mono uppercase">
                      No showroom expenses are currently entered.
                    </td>
                  </tr>
                ) : (
                  recentExpensesList.map((exp) => {
                    return (
                      <tr key={exp.id} className="hover:bg-white/5 transition-colors duration-150">
                        <td className="p-3 font-mono text-white font-bold">{exp.voucherNo}</td>
                        <td className="p-3 text-slate-400 font-semibold font-mono">
                          {new Date(exp.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                        </td>
                        <td className="p-3">
                          <span className="px-2.5 py-0.5 bg-red-500/10 border border-red-500/20 rounded-full text-[10px] text-red-400 font-bold">
                            {exp.category}
                          </span>
                        </td>
                        <td className="p-3 text-slate-200 font-medium truncate max-w-[120px]" title={exp.description}>
                          {exp.description}
                        </td>
                        <td className="p-3 text-right font-black font-mono text-white text-xs">
                          {exp.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-[10px] text-red-500 font-medium">AED</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
};
