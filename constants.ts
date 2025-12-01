import { FilterState } from './types';

export const CURRENT_DATE = new Date();
export const CURRENT_YEAR = CURRENT_DATE.getFullYear();
export const CURRENT_MONTH = CURRENT_DATE.getMonth() + 1;

export const INITIAL_FILTER: FilterState = {
  year: CURRENT_YEAR,
  month: CURRENT_MONTH,
};

export const MONTH_NAMES = [
  "一月", "二月", "三月", "四月", "五月", "六月",
  "七月", "八月", "九月", "十月", "十一月", "十二月"
];

export const AVAILABLE_YEARS = Array.from({ length: 10 }, (_, i) => CURRENT_YEAR - 5 + i);
