# Operations runbook

Use the Reports and Payments workspaces to review recorded sales and outstanding submissions. Confirm incoming UPI funds against the bank record before selecting Confirm received.

Check the email outbox in Integrations when a message remains pending. Delivery requires a configured email provider. A configured status alone does not verify delivery.

## Backups

Backup automation and a tested restore process are still pending. Before accepting real orders, arrange an independent database backup and verify a restore in a separate database. Keep customer data and backup files outside the repository.

## Launch checklist

- Confirm Supabase capacity and backup coverage for production.
- Obtain accountant approval for GST rates, HSN codes and invoice requirements.
- Configure real product photography and payment details.
- Complete the storefront UPI journey and verify it with a real payment.
- Test the printer, scanner, email delivery and shipping workflow on the intended hardware and accounts.
