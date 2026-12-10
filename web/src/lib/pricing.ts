// How an order is priced from a proven design. Parts come from the design's live prices;
// making, assembly and testing add 60% (covers printing, labour and our margin); shipping is a flat tracked rate.
export function orderQuote(partsCents: number, qty = 1) {
  const unit = Math.round((partsCents * 1.6) / 100) * 100 - 1; // e.g. $194.99
  const shipping = qty >= 5 ? 0 : 1490;
  return { unit, shipping, total: unit * qty + shipping };
}
export const money = (c: number) => `$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
