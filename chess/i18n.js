// Language: Arabic by default, English on request. Everything the user reads
// goes through here, so the whole app flips at once, not half of it.
const KEY = 'chess.lang.v1';
let lang = 'ar';
try {
  const saved = localStorage.getItem(KEY);
  if (saved === 'en' || saved === 'ar') lang = saved;
} catch (e) { /* private mode */ }

export const getLang = () => lang;
export const isAr = () => lang === 'ar';

export function setLang(l) {
  lang = l === 'en' ? 'en' : 'ar';
  try { localStorage.setItem(KEY, lang); } catch (e) {}
  document.documentElement.lang = lang;
  document.documentElement.dir = isAr() ? 'rtl' : 'ltr';
  document.body.classList.toggle('lang-en', !isAr());
}

export function toggleLang() {
  setLang(isAr() ? 'en' : 'ar');
  return lang;
}

// inline pair
export const t = (ar, en) => (lang === 'ar' ? ar : en);

// bilingual object: { ar, en } or a plain string
export function p(obj) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return isAr() ? obj.ar || obj.en || '' : obj.en || obj.ar || '';
}

export const pl = (obj) => (obj == null ? [] : (isAr() ? obj.ar : obj.en) || obj.ar || []);

// numbers stay latin in both languages, so notation reads the same
export const num = (n) => String(n);

setLang(lang);
