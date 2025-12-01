import React from 'react';
import { StockSummary } from '../types';

interface Props {
  data: StockSummary[];
}

const SummaryTable: React.FC<Props> = ({ data }) => {
  if (data.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-slate-200 mt-6">
        <p className="text-xl text-slate-500">此期間尚無數據。</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl shadow-sm border border-slate-200 bg-white mt-6">
      <table className="w-full text-left text-slate-600 min-w-max">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            <th scope="col" className="px-6 py-4 text-lg font-bold text-slate-700 uppercase">貨號 (ID)</th>
            <th scope="col" className="px-6 py-4 text-lg font-bold text-slate-700 uppercase">尺寸</th>
            <th scope="col" className="px-6 py-4 text-lg font-bold text-emerald-600 text-right uppercase">本月進貨</th>
            <th scope="col" className="px-6 py-4 text-lg font-bold text-rose-600 text-right uppercase">本月銷貨</th>
            <th scope="col" className="px-6 py-4 text-lg font-bold text-slate-900 text-right uppercase">總庫存</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={`${item.itemId}-${item.size}`} className="bg-white border-b border-slate-100 hover:bg-slate-50">
              <td className="px-6 py-5 text-lg font-medium text-slate-900">{item.itemId}</td>
              <td className="px-6 py-5 text-lg">{item.size}</td>
              <td className="px-6 py-5 text-lg text-right">{item.totalIn}</td>
              <td className="px-6 py-5 text-lg text-right">{item.totalOut}</td>
              <td className={`px-6 py-5 text-lg text-right font-bold ${item.currentStock < 5 ? 'text-amber-600' : 'text-slate-900'}`}>
                {item.currentStock}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SummaryTable;
