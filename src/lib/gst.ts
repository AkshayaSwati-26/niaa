import { divideRounded, toPaise } from "./money";

/** Rate is a percentage with up to two decimal places, for example "5.00". */
export function inclusiveGst(totalPaise: number, rate: string, supplierState: string, supplyState: string) {
  const basisPoints = toPaise(rate);
  if (!Number.isSafeInteger(totalPaise) || totalPaise < 0 || basisPoints < 0 || basisPoints > 10000 || !supplierState || !supplyState) throw new Error("Provide a valid amount, GST rate and states.");
  const tax = divideRounded(totalPaise * basisPoints, 10000 + basisPoints);
  const sameState = supplierState.trim().toUpperCase() === supplyState.trim().toUpperCase();
  const cgst = sameState ? Math.floor(tax / 2) : 0;
  return { taxable: totalPaise - tax, cgst, sgst: sameState ? tax - cgst : 0, igst: sameState ? 0 : tax, total: totalPaise };
}

export function financialYear(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", year: "numeric", month: "numeric" }).formatToParts(date);
  const year = Number(parts.find(p => p.type === "year")?.value);
  const month = Number(parts.find(p => p.type === "month")?.value);
  const start = month < 4 ? year - 1 : year;
  return `${start}-${String(start + 1).slice(-2)}`;
}
