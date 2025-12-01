import * as XLSX from 'xlsx';
import { Transaction } from '../types';

export const exportToExcel = (transactions: Transaction[], filename: string) => {
  const ws = XLSX.utils.json_to_sheet(transactions);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Transactions");
  XLSX.writeFile(wb, `${filename}.xlsx`);
};

export const importFromExcel = (file: File): Promise<Transaction[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json<Transaction>(sheet);
        
        // Basic validation
        const validData = jsonData.filter(item => 
          item.date && item.type && item.itemId && item.size && item.quantity
        );
        
        // Ensure quantity is number and add IDs if missing
        const processedData = validData.map(item => ({
          ...item,
          id: item.id || crypto.randomUUID(),
          quantity: Number(item.quantity)
        }));

        resolve(processedData);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
};