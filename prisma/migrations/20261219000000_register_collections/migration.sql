CREATE TABLE "CustomPayment" (
    "id" TEXT NOT NULL,
    "enquiryId" TEXT NOT NULL,
    "shiftId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "method" TEXT NOT NULL,
    "reference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomPayment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CustomPayment_key_key" ON "CustomPayment"("key");
CREATE INDEX "CustomPayment_enquiryId_createdAt_idx" ON "CustomPayment"("enquiryId", "createdAt");
CREATE INDEX "CustomPayment_shiftId_createdAt_idx" ON "CustomPayment"("shiftId", "createdAt");
ALTER TABLE "CustomPayment" ADD CONSTRAINT "CustomPayment_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CustomPayment" ADD CONSTRAINT "CustomPayment_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "PosShift"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "PosCashMovement" (
    "id" TEXT NOT NULL,
    "shiftId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PosCashMovement_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PosCashMovement_key_key" ON "PosCashMovement"("key");
CREATE INDEX "PosCashMovement_shiftId_createdAt_idx" ON "PosCashMovement"("shiftId", "createdAt");
ALTER TABLE "PosCashMovement" ADD CONSTRAINT "PosCashMovement_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "PosShift"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
