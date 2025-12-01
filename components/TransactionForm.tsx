import React, { useState, useEffect, useMemo } from 'react';
import { Transaction, TransactionType } from '../types';
import { PlusCircle, MinusCircle, RotateCcw } from 'lucide-react';

interface InventoryItem {
  itemId: string;
  size: string;
  stock: number;
}

interface Props {
  onAdd: (t: Omit<Transaction, 'id'>) => void;
  defaultType?: TransactionType;
  onTypeChange?: (type: TransactionType) => void;
  selectedYear: number;
  selectedMonth: number;
  inventoryStatus?: InventoryItem[]; // Pass available inventory for validation
}

const TransactionForm: React.FC<Props> = ({ 
  onAdd, 
  defaultType = 'IN', 
  onTypeChange,
  selectedYear,
  selectedMonth,
  inventoryStatus = []
}) => {
  // Helper to determine initial date
  const getInitialDate = (year: number, month: number) => {
    const today = new Date();
    // If selected filter matches current real-time month/year, use today
    if (year === today.getFullYear() && month === (today.getMonth() + 1)) {
      return today.toISOString().split('T')[0];
    }
    // Otherwise default to the 1st of that month
    const m = month.toString().padStart(2, '0');
    return `${year}-${m}-01`;
  };

  const [formData, setFormData] = useState({
    date: getInitialDate(selectedYear, selectedMonth),
    type: defaultType,
    itemId: '',
    size: '',
    quantity: 1,
    note: ''
  });

  const [showSuggestions, setShowSuggestions] = useState(false);
  
  // Sync date when global filter changes
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      date: getInitialDate(selectedYear, selectedMonth)
    }));
  }, [selectedYear, selectedMonth]);

  // Reset Item/Size when type changes to ensure clean state
  useEffect(() => {
    setFormData(prev => ({ ...prev, itemId: '', size: '', quantity: 1, note: '' }));
    setShowSuggestions(false);
  }, [formData.type]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({
      ...formData,
      quantity: Number(formData.quantity)
    });
    // Reset fields except date and type
    setFormData(prev => ({ ...prev, itemId: '', size: '', quantity: 1, note: '' }));
    setShowSuggestions(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    setFormData(prev => {
      const updates = { ...prev, [name]: value };
      
      // If ItemId changes in Select Mode, reset Size
      // Logic: If user is picking from stock, and changes item, the old size might not exist for new item
      if (name === 'itemId' && (prev.type === 'OUT' || prev.type === 'RETURN_IN')) {
        updates.size = ''; 
      }
      return updates;
    });

    if (name === 'type' && onTypeChange) {
      onTypeChange(value as TransactionType);
    }

    // Show suggestions for IN only (since OUT/RETURN_IN uses dropdowns now)
    if (name === 'itemId' && formData.type === 'IN') {
      setShowSuggestions(true);
    }
  };

  // --- Logic for Dropdowns/Autocomplete ---

  // Determine if the current mode requires selecting from existing stock
  // OUT (Sales) and RETURN_IN (Purchase Return) both require existing stock to operate
  const isStockSelectionMode = formData.type === 'OUT' || formData.type === 'RETURN_IN';
  
  // 1. Get unique Item IDs from inventory (used for dropdowns and autocomplete)
  const allExistingItemIds = useMemo(() => {
    const ids = new Set(inventoryStatus.map(i => i.itemId));
    return Array.from(ids).sort();
  }, [inventoryStatus]);

  // 2. Filter logic for Autocomplete in IN mode
  const filteredSuggestions = useMemo(() => {
    // Only show suggestions for 'IN' type
    if (formData.type !== 'IN' || !formData.itemId) return [];
    
    const lowerInput = formData.itemId.toLowerCase();
    return allExistingItemIds.filter(id => 
      id.toLowerCase().includes(lowerInput) && 
      id !== formData.itemId // Don't show if it's already an exact match
    );
  }, [allExistingItemIds, formData.itemId, formData.type]);

  // 3. Get available sizes for the selected Item ID (Stock Selection Mode)
  const availableSizes = useMemo(() => {
    if (!formData.itemId) return [];
    return inventoryStatus
      .filter(i => i.itemId === formData.itemId)
      .map(i => ({ size: i.size, stock: i.stock }))
      .sort((a, b) => a.size.localeCompare(b.size));
  }, [inventoryStatus, formData.itemId]);

  // 4. Calculate Max Quantity
  const maxQuantity = useMemo(() => {
    if (isStockSelectionMode) {
      // Find the specific item variant
      const item = inventoryStatus.find(i => i.itemId === formData.itemId && i.size === formData.size);
      // Return stock or 1 if not found yet
      return item ? item.stock : 1;
    }
    // For IN mode, default max is 20 (as requested previously)
    return 20;
  }, [isStockSelectionMode, inventoryStatus, formData.itemId, formData.size]);

  // Generate numbers for the dropdown based on maxQuantity
  const quantityOptions = useMemo(() => {
    const safeMax = Math.max(1, maxQuantity); // Ensure at least 1
    // Handle edge case of very large stock, though native select can handle reasonable amounts.
    // If stock > 200, maybe cap UI? But user asked for "stock max". We'll trust browser performance.
    return Array.from({ length: safeMax }, (_, i) => i + 1);
  }, [maxQuantity]);

  // Ensure selected quantity is valid when maxQuantity changes
  useEffect(() => {
    if (Number(formData.quantity) > maxQuantity) {
      setFormData(prev => ({ ...prev, quantity: maxQuantity > 0 ? 1 : 1 }));
    }
  }, [maxQuantity, formData.quantity]);

  const selectSuggestion = (id: string) => {
    setFormData(prev => ({ ...prev, itemId: id }));
    setShowSuggestions(false);
  };

  const inputClasses = "w-full px-4 py-3 text-lg border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition h-14 bg-yellow-50 text-blue-600 placeholder-slate-400";
  
  // Helper styles based on type
  const getButtonColor = () => {
    switch (formData.type) {
      case 'IN': return 'bg-emerald-600 hover:bg-emerald-700';
      case 'RETURN_IN': return 'bg-amber-600 hover:bg-amber-700';
      case 'OUT': return 'bg-rose-600 hover:bg-rose-700';
      default: return 'bg-blue-600';
    }
  };

  const getButtonText = () => {
    switch (formData.type) {
      case 'IN': return '確認進貨';
      case 'RETURN_IN': return '確認退貨';
      case 'OUT': return '確認銷貨';
      default: return '確認';
    }
  };

  const getIcon = () => {
    switch (formData.type) {
      case 'IN': return <PlusCircle className="text-emerald-600 w-8 h-8" />;
      case 'RETURN_IN': return <RotateCcw className="text-amber-600 w-8 h-8" />;
      case 'OUT': return <MinusCircle className="text-rose-600 w-8 h-8" />;
    }
  };

  const getTitle = () => {
    switch (formData.type) {
      case 'IN': return '新增進貨記錄 (IN)';
      case 'RETURN_IN': return '新增進貨退貨 (RETURN_IN)';
      case 'OUT': return '新增銷貨記錄 (OUT)';
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
      <div className="flex items-center gap-3 mb-6">
        {getIcon()}
        <h2 className="text-2xl font-bold text-slate-800">
          {getTitle()}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
        {/* Date */}
        <div className="lg:col-span-1">
          <label className="block text-xl font-medium text-slate-700 mb-2">日期</label>
          <input
            type="date"
            name="date"
            required
            value={formData.date}
            onChange={handleChange}
            className={inputClasses}
          />
        </div>

        {/* Type */}
        <div className="lg:col-span-1">
          <label className="block text-xl font-medium text-slate-700 mb-2">類型</label>
          <select
            name="type"
            value={formData.type}
            onChange={handleChange}
            className={inputClasses}
          >
            <option value="IN">進貨 (IN)</option>
            <option value="RETURN_IN">進貨退貨 (RETURN_IN)</option>
            <option value="OUT">銷貨 (OUT)</option>
          </select>
        </div>

        {/* Item ID */}
        <div className="lg:col-span-1 relative">
          <label className="block text-xl font-medium text-slate-700 mb-2">貨號 / SKU</label>
          {isStockSelectionMode ? (
            <select
              name="itemId"
              required
              value={formData.itemId}
              onChange={handleChange}
              className={inputClasses}
            >
              <option value="">請選擇貨號</option>
              {allExistingItemIds.length > 0 ? (
                allExistingItemIds.map(id => (
                  <option key={id} value={id}>{id}</option>
                ))
              ) : (
                <option value="" disabled>無庫存</option>
              )}
            </select>
          ) : (
             <div className="relative">
              <input
                type="text"
                name="itemId"
                required
                placeholder="例如 A001"
                value={formData.itemId}
                onChange={handleChange}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)} // Delay to allow click
                autoComplete="off"
                className={inputClasses}
              />
              {/* Autocomplete Dropdown */}
              {showSuggestions && filteredSuggestions.length > 0 && (
                <ul className="absolute z-10 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-y-auto mt-1">
                  {filteredSuggestions.map(id => (
                    <li 
                      key={id}
                      onClick={() => selectSuggestion(id)}
                      className="px-4 py-3 text-lg hover:bg-yellow-50 hover:text-blue-600 cursor-pointer text-slate-700 border-b border-slate-100 last:border-0"
                    >
                      {id}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Size */}
        <div className="lg:col-span-1">
          <label className="block text-xl font-medium text-slate-700 mb-2">尺寸</label>
          {isStockSelectionMode ? (
            <select
              name="size"
              required
              value={formData.size}
              onChange={handleChange}
              className={inputClasses}
              disabled={!formData.itemId}
            >
              <option value="">請選擇尺寸</option>
              {availableSizes.map(({ size, stock }) => (
                <option key={size} value={size}>
                  {size} (庫存: {stock})
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              name="size"
              required
              placeholder="M, 42"
              value={formData.size}
              onChange={handleChange}
              className={inputClasses}
            />
          )}
        </div>

        {/* Quantity */}
        <div className="lg:col-span-1">
          <label className="block text-xl font-medium text-slate-700 mb-2">數量</label>
          <select
            name="quantity"
            required
            value={formData.quantity}
            onChange={handleChange}
            className={inputClasses}
          >
            {quantityOptions.map((num) => (
              <option key={num} value={num}>
                {num}
              </option>
            ))}
          </select>
        </div>

        {/* Note */}
        <div className="lg:col-span-1">
          <label className="block text-xl font-medium text-slate-700 mb-2">
            {formData.type === 'OUT' ? '客戶 / 備註' : (formData.type === 'RETURN_IN' ? '原因 / 備註' : '供應商 / 備註')}
          </label>
          <input
            type="text"
            name="note"
            placeholder="選填備註"
            value={formData.note}
            onChange={handleChange}
            className={inputClasses}
          />
        </div>
      </div>

      <div className="mt-8 flex justify-end">
        <button
          type="submit"
          className={`w-full md:w-auto px-8 py-4 rounded-lg text-xl font-bold text-white transition shadow-sm ${getButtonColor()}`}
        >
          {getButtonText()}
        </button>
      </div>
    </form>
  );
};

export default TransactionForm;