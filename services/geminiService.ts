import { GoogleGenAI } from "@google/genai";
import { StockSummary, FilterState } from '../types';
import { MONTH_NAMES } from '../constants';

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key not found");
  return new GoogleGenAI({ apiKey });
};

export const generateInventoryAnalysis = async (
  summary: StockSummary[],
  filter: FilterState
): Promise<string> => {
  try {
    const client = getClient();
    
    // Prepare data context for the AI
    const dataContext = JSON.stringify(summary.slice(0, 50)); // Limit payload size if necessary
    const monthName = MONTH_NAMES[filter.month - 1];
    
    const prompt = `
      作為一位專業的庫存分析師，請分析 ${filter.year} 年 ${monthName} 的庫存摘要數據。
      
      數據格式: JSON 陣列包含 { itemId (貨號), size (尺寸), totalIn (本月進貨), totalOut (本月銷貨), currentStock (目前庫存) }。
      數據內容: ${dataContext}
      
      請以 Markdown 格式提供一份繁體中文的簡明報告，包含以下幾點：
      1. **熱銷商品**: 哪些貨號/尺寸的銷貨量 (totalOut) 最高？
      2. **庫存警示**: 找出低庫存 (例如 < 5) 但高銷量的商品，或是滯銷商品 (高庫存但 0 銷量)。
      3. **行動建議**: 針對補貨或促銷活動的具體建議。
      
      語氣請保持專業且有幫助。
    `;

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "目前無法產生分析報告。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "錯誤：無法產生分析。請確認您的 API 金鑰設定正確。";
  }
};
