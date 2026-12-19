import type { Prisma } from "@prisma/client";
import { financialYear } from "./gst";

/** Allocate within the same transaction that creates the invoice or credit note. */
export async function nextInvoiceNumber(tx: Prisma.TransactionClient, series: "INV" | "CN", date = new Date()) {
  const year = financialYear(date);
  const rows = await tx.$queryRaw<{ lastNumber: number }[]>`
    INSERT INTO "InvoiceSequence" ("series", "year", "lastNumber") VALUES (${series}, ${year}, 1)
    ON CONFLICT ("series", "year") DO UPDATE SET "lastNumber" = "InvoiceSequence"."lastNumber" + 1
    RETURNING "lastNumber"`;
  return `${series === "INV" ? "I" : "C"}${year.slice(2, 4)}${year.slice(-2)}/${String(rows[0].lastNumber).padStart(6, "0")}`;
}
