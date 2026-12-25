# Point of sale

Open `/pos` using a staff account with register access.

1. Enter opening cash and open a shift.
2. Search by product name, SKU or barcode, filter by category, then select variants and adjust quantities. Press Enter after scanning to add a matching item.
3. Select a customer if needed, apply line discounts or a bill coupon, and review the GST preview. Choose a payment method. For a split payment, enter the UPI portion and its reference.
4. Complete the sale after confirming receipt of funds. Print the 58 mm, 80 mm or A4 receipt from the confirmation panel, or open a WhatsApp or email summary.
5. Hold a bill to resume it during the same shift. Clear the current bill before resuming another.
6. Review the shift report, count the cash drawer and close the shift.

The register requires a connection to complete sales. Browser printing is available. Full and partial POS returns can be recorded at `/admin/returns` after the refund has been completed. Select quantities, review the calculated refund, and choose whether to restock. Shipping is included on the final return. Open the printable credit note after recording it. Thermal printers, scanners and live payment collection have not been verified.

Use Counter tools to collect tailoring advances or balances and record cash in or out. Collections update the custom-order balance and appear separately in the shift report. Cash collections and drawer movements affect expected cash. Record cash refunds in Returns with an open shift to deduct them from the drawer. Historical and mixed refunds require separate reconciliation. Resolve held bills before closing a shift. F2 opens catalog search, F4 opens payment, and Ctrl+H opens held bills.

The additive migration `20261219000000_register_collections` is required before using the new collections and drawer tools. Existing advance amounts remain on custom orders and are not backfilled as ledger entries.

For database testing, use a disposable local database. The existing seed updates product stock and can overwrite current stock quantities. Do not run it against a live database without reviewing the seed data first.
