import React from 'react';
import { Transaction } from '../types';
import { Trash2 } from 'lucide-react';

interface Props {
  transactions: Transaction[];
  onDelete: (id: string) => void;
}

const TransactionList: React.FC<Props> = ({ transactions, onDelete }) => {
  if (transactions.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-slate-200">
        <p className="text-xl text-slate-500">此期間無交易記錄。</p>
      </div>
    );
  }

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'IN':
        return <span className="px-3 py-1 rounded-md text-base font-bold bg-emerald-100 text-emerald-800">進貨</span>;
      case 'RETURN_IN':
        return <span className="px-3 py-1 rounded-md text-base font-bold bg-amber-100 text-amber-800">進貨退貨</span>;
      case 'OUT':
        return <span className="px-3 py-1 rounded-md text-base font-bold bg-rose-100 text-rose-800">銷貨</span>;
      default:
        return <span className="px-3 py-1 rounded-md text-base font-bold bg-slate-100 text-slate-800">{type}</span>;
    }
  };

  return (
    <div className="overflow-x-auto rounded-xl shadow-sm border border-slate-200 bg-white">
      <table className="w-full text-left text-slate-600 min-w-max">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            <th className="px-6 py-4 text-lg font-bold text-slate-700">日期</th>
            <th className="px-6 py-4 text-lg font-bold text-slate-700">類型</th>
            <th className="px-6 py-4 text-lg font-bold text-slate-700">貨號 (ID)</th>
            <th className="px-6 py-4 text-lg font-bold text-slate-700">尺寸</th>
            <th className="px-6 py-4 text-lg font-bold text-slate-700 text-right">數量</th>
            <th className="px-6 py-4 text-lg font-bold text-slate-700">備註 / 對象</th>
            <th className="px-6 py-4 text-lg font-bold text-slate-700 text-center">操作</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t.id} className="bg-white border-b border-slate-100 hover:bg-slate-50">
              <td className="px-6 py-5 text-lg">{t.date}</td>
              <td className="px-6 py-5">
                {getTypeBadge(t.type)}
              </td>
              <td className="px-6 py-5 text-lg font-medium text-slate-900">{t.itemId}</td>
              <td className="px-6 py-5 text-lg">{t.size}</td>
              <td className="px-6 py-5 text-lg text-right">{t.quantity}</td>
              <td className="px-6 py-5 text-lg text-slate-500 italic">{t.note}</td>
              <td className="px-6 py-5 text-center">
                <button
                  onClick={() => onDelete(t.id)}
                  className="p-2 text-slate-400 hover:text-red-500 transition hover:bg-red-50 rounded-full"
                  title="刪除記錄"
                >
                  <Trash2 className="w-6 h-6" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TransactionList;