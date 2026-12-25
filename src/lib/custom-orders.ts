import { z } from "zod";

export const customStages = ["ENQUIRY", "QUOTED", "ADVANCE_PAID", "IN_PRODUCTION", "TRIAL", "READY", "DELIVERED"] as const;
export const customDetails = z.object({
  title: z.string().min(1).max(150), stage: z.enum(customStages),
  quote: z.number().int().min(0), advance: z.number().int().min(0),
  due: z.string().max(10), artisan: z.string().max(100), measurements: z.string().max(2000),
  reference: z.string().max(500), customerNote: z.string().max(1000),
}).refine(d => d.advance <= d.quote, "Advance exceeds quote.");

export function applyCustomCollection(details: z.infer<typeof customDetails>, amount: number) {
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > details.quote - details.advance)
    throw new Error("Payment must be positive and within the outstanding balance.");
  return { ...details, advance: details.advance + amount,
    stage: details.stage === "ENQUIRY" || details.stage === "QUOTED" ? "ADVANCE_PAID" as const : details.stage };
}
