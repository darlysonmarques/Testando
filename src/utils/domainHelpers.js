import { getTodayKey } from './dates.js';
import { CUSTOM_CATEGORY_PALETTE, FINANCE_EXPENSE_TYPES } from '../data/domainConstants.js';

export const getFinanceCategoriesList = (finObj) => {
  const customList = Array.isArray(finObj?.customCategories) ? finObj.customCategories : [];
  const mappedCustom = customList
    .filter((c) => c && c.id && c.label)
    .map((c) => {
      const pal = CUSTOM_CATEGORY_PALETTE.find((p) => p.id === c.colorId) || CUSTOM_CATEGORY_PALETTE[0];
      return {
        id: String(c.id),
        label: String(c.label).trim().slice(0, 22),
        badge: pal.badge,
        dot: c.dot || pal.dot,
        isCustom: true
      };
    });
  return [...FINANCE_EXPENSE_TYPES, ...mappedCustom];
};

export const getTomorrowKey = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return getTodayKey(d);
};
