CREATE TABLE "Payment" (
  "id" TEXT NOT NULL, "orderId" TEXT NOT NULL, "provider" TEXT NOT NULL, "method" TEXT NOT NULL,
  "amount" INTEGER NOT NULL, "reference" TEXT, "status" TEXT NOT NULL DEFAULT 'INITIATED',
  "verifiedBy" TEXT, "verifiedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Payment_provider_reference_key" ON "Payment"("provider", "reference");
CREATE INDEX "Payment_orderId_status_idx" ON "Payment"("orderId", "status");
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "Outbox" (
  "id" TEXT NOT NULL, "dedupeKey" TEXT, "recipient" TEXT NOT NULL, "subject" TEXT NOT NULL,
  "text" TEXT NOT NULL, "html" TEXT, "status" TEXT NOT NULL DEFAULT 'PENDING', "attempts" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "sentAt" TIMESTAMP(3),
  CONSTRAINT "Outbox_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Outbox_dedupeKey_key" ON "Outbox"("dedupeKey");
CREATE INDEX "Outbox_status_createdAt_idx" ON "Outbox"("status", "createdAt");
