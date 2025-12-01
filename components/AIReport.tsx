import React, { useState } from 'react';
import { Bot, RefreshCw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { generateInventoryAnalysis } from '../services/geminiService';
import { StockSummary, FilterState } from '../types';

interface Props {
  summary: StockSummary[];
  filter: FilterState;
}

const AIReport: React.FC<Props> = ({ summary, filter }) => {
  const [report, setReport] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    const result = await generateInventoryAnalysis(summary, filter);
    setReport(result);
    setLoading(false);
  };

  return (
    <div className="bg-gradient-to-br from-indigo-50 to-blue-50 border border-blue-100 rounded-xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3 text-indigo-900">
          <Bot className="w-8 h-8" />
          <h2 className="text-2xl font-bold">AI 庫存分析師</h2>
        </div>
        <button
          onClick={handleGenerate}
          disabled={loading || summary.length === 0}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed text-lg font-medium"
        >
          {loading ? (
            <RefreshCw className="w-5 h-5 animate-spin" />
          ) : (
            <Bot className="w-5 h-5" />
          )}
          {loading ? '分析中...' : '產生報告'}
        </button>
      </div>

      {report && (
        <div className="prose prose-lg max-w-none text-slate-700 bg-white p-6 rounded-lg border border-indigo-100 shadow-sm">
          <ReactMarkdown>{report}</ReactMarkdown>
        </div>
      )}

      {!report && !loading && (
        <p className="text-slate-500 text-lg italic">
          點擊「產生報告」以獲取由 Gemini 提供的月度績效、庫存水位及補貨建議。
        </p>
      )}
    </div>
  );
};

export default AIReport;
