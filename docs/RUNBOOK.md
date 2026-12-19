# Operations runbook

Use the Reports and Payments workspaces to review recorded sales and outstanding submissions. Confirm incoming UPI funds against the bank record before selecting Confirm received.

Check the email outbox in Integrations when a message remains pending. Delivery requires a configured email provider. A configured status alone does not verify delivery.

## Backups

Backup automation and a tested restore process are still pending. Before accepting real orders, arrange an independent database backup and verify a restore in a separate database. Keep customer data and backup files outside the repository.

## Launch checklist

- Confirm Supabase capacity and backup coverage for production.
- Obtain accountant approval for GST rates, HSN codes and invoice requirements.
- Configure real product photography and payment details.
- Verify the signed-in storefront UPI journey with a real payment.
- Test the printer, scanner, email delivery and shipping workflow on the intended hardware and accounts.

## Tax documents

Set the supplier name, address, GSTIN and state name in the environment. Enter HSN and GST rates on each variant. Configure shipping and collection fee tax details with your accountant. Online customers can enter the place of supply and recipient GSTIN at checkout. New invoices retain a tax snapshot when payment is recorded. Missing information produces a draft. Historical invoices without a snapshot require manual review.

The document fields follow the [CBIC invoice rules](https://cbic-gst.gov.in/gst-invoice-rules.html). Have your accountant confirm tax treatment, state codes, invoice format and any e-invoicing obligations before issuing documents.
