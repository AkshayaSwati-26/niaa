import type { searchRegister, previewRegisterBill, submitRegisterSale, registerState } from "@/app/pos/actions";

export type Variant = Awaited<ReturnType<typeof searchRegister>>[number];
export type BillLine = { variant: Variant; qty: number; discount: number };
export type BillPreview = Awaited<ReturnType<typeof previewRegisterBill>>;
export type Sale = Awaited<ReturnType<typeof submitRegisterSale>>;
export type Shift = NonNullable<Awaited<ReturnType<typeof registerState>>>;
export type Method = "cash" | "upi" | "card";
export const money = (rupees: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(rupees);
export const paise = (amount: number) => money(amount / 100);
export const field = "min-h-11 rounded-xl border border-[#4A1230]/25 bg-white px-3 text-[#4A1230] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3345F]";
export const primary = "min-h-11 rounded-xl bg-[#A3345F] px-5 font-medium text-white hover:bg-[#84264c] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3345F]";
export const secondary = "min-h-11 rounded-xl border border-[#4A1230]/25 bg-white px-4 text-[#4A1230] hover:bg-[#FBF6EE] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3345F]";
export function productImage(value: string) {
  try { const images = JSON.parse(value); return Array.isArray(images) && typeof images[0] === "string" ? images[0] : ""; }
  catch { return ""; }
}
