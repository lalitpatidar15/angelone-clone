export const fmtINR = (n, decimals = 2) => {
  const num = Number(n || 0);
  return num.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};

export const fmtCompact = (n) => {
  const num = Number(n || 0);
  if (Math.abs(num) >= 10000000) return `${(num / 10000000).toFixed(2)}Cr`;
  if (Math.abs(num) >= 100000) return `${(num / 100000).toFixed(2)}L`;
  if (Math.abs(num) >= 1000) return `${(num / 1000).toFixed(2)}K`;
  return num.toFixed(2);
};

export const fmtDate = (s) => {
  if (!s) return '-';
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const pnlClass = (n) => (Number(n) >= 0 ? 'pos' : 'neg');
export const signNum = (n, decimals = 2) => {
  const num = Number(n || 0);
  const sign = num > 0 ? '+' : '';
  return `${sign}${fmtINR(num, decimals)}`;
};
