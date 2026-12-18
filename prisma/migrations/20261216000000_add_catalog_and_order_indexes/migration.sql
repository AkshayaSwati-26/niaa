CREATE INDEX "Product_active_createdAt_idx" ON "Product"("active", "createdAt");
CREATE INDEX "Product_category_idx" ON "Product"("category");
CREATE INDEX "Order_userId_status_idx" ON "Order"("userId", "status");
CREATE INDEX "OrderItem_variantId_idx" ON "OrderItem"("variantId");
