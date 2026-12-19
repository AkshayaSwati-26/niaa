CREATE TABLE "PosShift" (
  "id" TEXT NOT NULL, "staffId" TEXT NOT NULL, "openingCash" INTEGER NOT NULL,
  "countedCash" INTEGER, "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "closedAt" TIMESTAMP(3),
  CONSTRAINT "PosShift_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PosShift_staffId_closedAt_idx" ON "PosShift"("staffId", "closedAt");
CREATE UNIQUE INDEX "PosShift_one_open_per_staff" ON "PosShift"("staffId") WHERE "closedAt" IS NULL;
ALTER TABLE "OrderItem" ADD COLUMN "discount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "saleKey" TEXT, ADD COLUMN "shiftId" TEXT;
CREATE UNIQUE INDEX "Order_saleKey_key" ON "Order"("saleKey");
ALTER TABLE "Order" ADD CONSTRAINT "Order_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "PosShift"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "PosDraft" (
  "id" TEXT NOT NULL, "shiftId" TEXT NOT NULL, "label" TEXT NOT NULL, "data" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "PosDraft_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "PosDraft" ADD CONSTRAINT "PosDraft_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "PosShift"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
