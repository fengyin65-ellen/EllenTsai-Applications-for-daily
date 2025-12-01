export type TransactionType = 'IN' | 'OUT' | 'RETURN_IN';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  itemId: string; // SKU or Item Number
  size: string;
  quantity: number;
  note: string; // Customer name or remarks
}

export interface StockSummary {
  itemId: string;
  size: string;
  totalIn: number;
  totalOut: number;
  currentStock: number;
}

export interface FilterState {
  year: number;
  month: number; // 1-12
}

export interface YearlyStats {
  name: string;
  in: number;
  out: number;
}