import React, { useState, useEffect, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { 
  LayoutDashboard, ShoppingCart, Truck, Database, FileSpreadsheet, Download, Upload, Search 
} from 'lucide-react';
import { Transaction, FilterState, StockSummary } from './types';
import { INITIAL_FILTER, MONTH_NAMES, AVAILABLE_YEARS } from './constants';
import { saveTransactions, loadTransactions } from './services/storageService';
import { exportToExcel, importFromExcel } from './services/excelService';

import TransactionForm from './components/TransactionForm';
import TransactionList from './components/TransactionList';
import SummaryTable from './components/SummaryTable';
import AIReport from './components/AIReport';

function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filter, setFilter] = useState<FilterState>(INITIAL_FILTER);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'in' | 'out' | 'stock'>('dashboard');

  // Load data on mount
  useEffect(() => {
    const loaded = loadTransactions();
    setTransactions(loaded);
  }, []);

  // Save data on change
  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  // Handlers
  const handleAddTransaction = (t: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = {
      ...t,
      id: crypto.randomUUID()
    };
    setTransactions(prev => [...prev, newTransaction]);
  };

  const handleDeleteTransaction = (id: string) => {
    if (confirm('確定要刪除這筆記錄嗎？')) {
      setTransactions(prev => prev.filter(t => t.id !== id));
    }
  };

  const handleExport = () => {
    exportToExcel(transactions, `inventory_${filter.year}_${filter.month}`);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const imported = await importFromExcel(e.target.files[0]);
        setTransactions(prev => [...prev, ...imported]);
        alert(`成功匯入 ${imported.length} 筆記錄。`);
      } catch (error) {
        alert("匯入失敗，請確認檔案格式正確。");
        console.error(error);
      }
    }
  };

  // derived state: Filtered transactions for current view (Month/Year + Search)
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const d = new Date(t.date);
      const matchDate = d.getFullYear() === filter.year && (d.getMonth() + 1) === filter.month;
      
      const searchLower = searchTerm.toLowerCase();
      const matchSearch = 
        t.itemId.toLowerCase().includes(searchLower) ||
        t.size.toLowerCase().includes(searchLower) ||
        t.note.toLowerCase().includes(searchLower);

      return matchDate && matchSearch;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, filter, searchTerm]);

  // derived state: Stock Summary (Filtered by Search and Current Month for IN/OUT stats)
  const stockSummary = useMemo(() => {
    const summaryMap = new Map<string, StockSummary>();

    // We need calculate global stock, but filtered In/Out for the month
    transactions.forEach(t => {
      const key = `${t.itemId}-${t.size}`;
      if (!summaryMap.has(key)) {
        summaryMap.set(key, {
          itemId: t.itemId,
          size: t.size,
          totalIn: 0,
          totalOut: 0,
          currentStock: 0
        });
      }
      
      const entry = summaryMap.get(key)!;
      
      // All time calculation for stock
      // IN adds stock, OUT removes stock, RETURN_IN removes stock
      if (t.type === 'IN') {
        entry.currentStock += t.quantity;
      } else if (t.type === 'RETURN_IN') {
        entry.currentStock -= t.quantity;
      } else {
        entry.currentStock -= t.quantity;
      }

      // Monthly calculation
      const d = new Date(t.date);
      if (d.getFullYear() === filter.year && (d.getMonth() + 1) === filter.month) {
        if (t.type === 'IN') {
          entry.totalIn += t.quantity;
        } else if (t.type === 'RETURN_IN') {
          // RETURN_IN reduces the total purchased amount for the month (Net Purchase)
          entry.totalIn -= t.quantity;
        } else {
          entry.totalOut += t.quantity;
        }
      }
    });

    let results = Array.from(summaryMap.values());

    // Apply search filter to summary
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      results = results.filter(item => 
        item.itemId.toLowerCase().includes(searchLower) ||
        item.size.toLowerCase().includes(searchLower)
      );
    }

    return results;
  }, [transactions, filter, searchTerm]);

  // Derived state: Global Inventory Status for Form Dropdowns (Unfiltered by month/search)
  // This ensures the dropdowns show everything currently in stock regardless of what month we are viewing
  const globalInventoryStatus = useMemo(() => {
    const map = new Map<string, number>(); // key: itemId-size, value: stock
    
    transactions.forEach(t => {
      const key = `${t.itemId}::${t.size}`;
      const qty = t.quantity;
      const current = map.get(key) || 0;
      
      if (t.type === 'IN') {
        map.set(key, current + qty);
      } else if (t.type === 'RETURN_IN') {
        map.set(key, current - qty);
      } else {
        map.set(key, current - qty);
      }
    });

    return Array.from(map.entries())
      .map(([key, stock]) => {
        const [itemId, size] = key.split('::');
        return { itemId, size, stock };
      })
      .filter(item => item.stock > 0); // Only return items with positive stock
  }, [transactions]);


  // Chart Data Preparation
  const chartData = useMemo(() => {
    return stockSummary.slice(0, 10).map(item => ({
      name: `${item.itemId} (${item.size})`,
      "進貨": item.totalIn,
      "銷貨": item.totalOut,
      "庫存": item.currentStock
    }));
  }, [stockSummary]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row justify-between items-center py-4 gap-4">
            
            {/* Title */}
            <div className="flex items-center gap-3 w-full lg:w-auto">
              <div className="bg-blue-600 p-2 rounded-lg shrink-0">
                <Database className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-slate-800">進銷存大師</h1>
            </div>

            {/* Controls */}
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
              
              {/* Search Bar */}
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                <input 
                  type="text" 
                  placeholder="搜尋貨號、尺寸、備註..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-3 rounded-lg bg-slate-100 text-lg focus:ring-2 focus:ring-blue-500 w-full sm:w-64 placeholder-slate-400 outline-none transition"
                />
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                {/* Filters */}
                <select
                  value={filter.year}
                  onChange={(e) => setFilter(prev => ({ ...prev, year: Number(e.target.value) }))}
                  className="bg-slate-100 border-none rounded-lg text-lg font-medium py-3 pl-4 pr-8 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  {AVAILABLE_YEARS.map(y => <option key={y} value={y}>{y} 年</option>)}
                </select>
                
                <select
                  value={filter.month}
                  onChange={(e) => setFilter(prev => ({ ...prev, month: Number(e.target.value) }))}
                  className="bg-slate-100 border-none rounded-lg text-lg font-medium py-3 pl-4 pr-8 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>

                <div className="h-8 w-px bg-slate-200 mx-1 hidden sm:block"></div>

                {/* Actions */}
                <div className="flex gap-2">
                   <label className="p-3 text-slate-500 hover:text-blue-600 hover:bg-slate-50 rounded-lg cursor-pointer transition" title="匯入 Excel">
                      <Upload className="w-6 h-6" />
                      <input type="file" onChange={handleImport} accept=".xlsx, .xls" className="hidden" />
                   </label>
                   <button onClick={handleExport} className="p-3 text-slate-500 hover:text-blue-600 hover:bg-slate-50 rounded-lg transition" title="匯出 Excel">
                      <Download className="w-6 h-6" />
                   </button>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex space-x-2 -mb-px overflow-x-auto pb-1 hide-scrollbar">
            {[
              { id: 'dashboard', label: '儀表板', icon: LayoutDashboard },
              { id: 'in', label: '進貨管理', icon: Truck },
              { id: 'out', label: '銷貨管理', icon: ShoppingCart },
              { id: 'stock', label: '庫存表', icon: FileSpreadsheet },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={`
                  flex items-center gap-2 py-4 px-4 text-xl font-bold whitespace-nowrap transition border-b-4
                  ${activeTab === item.id 
                    ? 'border-blue-500 text-blue-600' 
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'}
                `}
              >
                <item.icon className="w-6 h-6" />
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                  <p className="text-xl font-medium text-slate-500">本月總進貨</p>
                  <p className="text-4xl font-bold text-emerald-600 mt-2">
                    {stockSummary.reduce((acc, curr) => acc + curr.totalIn, 0)} <span className="text-xl text-slate-400 font-normal">件</span>
                  </p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                  <p className="text-xl font-medium text-slate-500">本月總銷貨</p>
                  <p className="text-4xl font-bold text-rose-600 mt-2">
                    {stockSummary.reduce((acc, curr) => acc + curr.totalOut, 0)} <span className="text-xl text-slate-400 font-normal">件</span>
                  </p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                  <p className="text-xl font-medium text-slate-500">低庫存品項</p>
                  <p className="text-4xl font-bold text-amber-600 mt-2">
                    {stockSummary.filter(i => i.currentStock < 5).length} <span className="text-xl text-slate-400 font-normal">項</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 min-h-[450px]">
                  <h3 className="text-2xl font-bold text-slate-800 mb-6">熱門品項 Top 10</h3>
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                        <XAxis dataKey="name" tick={{fontSize: 14}} interval={0} angle={-45} textAnchor="end" height={80} />
                        <YAxis tick={{fontSize: 14}} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '16px' }}
                        />
                        <Legend wrapperStyle={{fontSize: '16px', paddingTop: '10px'}} />
                        <Bar dataKey="進貨" fill="#10B981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="銷貨" fill="#F43F5E" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xl">
                      無數據顯示
                    </div>
                  )}
                </div>

                <div className="space-y-8">
                  <AIReport summary={stockSummary} filter={filter} />
                </div>
              </div>
            </div>
          )}

          {/* Purchases Tab (Includes RETURN_IN) */}
          {activeTab === 'in' && (
            <div className="space-y-8">
              <TransactionForm 
                onAdd={handleAddTransaction} 
                defaultType="IN" 
                onTypeChange={(type) => { if (type === 'OUT') setActiveTab('out'); }}
                selectedYear={filter.year}
                selectedMonth={filter.month}
                inventoryStatus={globalInventoryStatus}
              />
              <TransactionList 
                transactions={filteredTransactions.filter(t => t.type === 'IN' || t.type === 'RETURN_IN')} 
                onDelete={handleDeleteTransaction}
              />
            </div>
          )}

          {/* Sales Tab */}
          {activeTab === 'out' && (
            <div className="space-y-8">
              <TransactionForm 
                onAdd={handleAddTransaction} 
                defaultType="OUT" 
                onTypeChange={(type) => { if (type === 'IN' || type === 'RETURN_IN') setActiveTab('in'); }}
                selectedYear={filter.year}
                selectedMonth={filter.month}
                inventoryStatus={globalInventoryStatus}
              />
              <TransactionList 
                transactions={filteredTransactions.filter(t => t.type === 'OUT')} 
                onDelete={handleDeleteTransaction}
              />
            </div>
          )}

          {/* Stock Tab */}
          {activeTab === 'stock' && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800">月度庫存統計表</h2>
              </div>
              <SummaryTable data={stockSummary} />
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

export default App;