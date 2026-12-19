ALTER TABLE "Order" ADD COLUMN "channel" TEXT NOT NULL DEFAULT 'ONLINE',
  ADD COLUMN "invoiceNumber" TEXT,
  ADD COLUMN "placeOfSupply" TEXT,
  ADD COLUMN "discount" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "balanceDue" INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX "Order_invoiceNumber_key" ON "Order"("invoiceNumber");
CREATE TABLE "InvoiceSequence" (
  "series" TEXT NOT NULL,
  "year" TEXT NOT NULL,
  "lastNumber" INTEGER NOT NULL,
  CONSTRAINT "InvoiceSequence_pkey" PRIMARY KEY ("series", "year")
);
