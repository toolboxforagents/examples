# n8n workflows

Open one of the workflow files below on GitHub and choose **Download raw file**. In a blank n8n workflow, open the **⋯** menu and choose **Import JSON** in n8n 3 or **Import → From file** in n8n 2. Both workflows use built-in nodes. Keep secrets in **Credentials** so they stay out of exported JSON.

## [Get an email when a price changes](watch-a-price.json)

1. In **Read the price**, select a **Bearer Auth** credential with a [Toolbox for Agents key](https://toolboxforagents.com/docs/keys).
2. Run through **Read the price**. Find the `Espresso` row in the [sample menu](https://toolboxforagents.com/samples/menu.html) and check that its price is `$3.20`.
3. In **Email the change**, choose an SMTP credential and set the sender and recipient addresses.
4. Publish the workflow. It runs daily at 8 am in the workflow time zone. The first scheduled run saves the price. Later changes trigger an email with both values. Manual runs do not save state.

If the email fails, the saved price stays the same. The next run compares the latest price with that saved value. If the price has already gone back, no email goes out.

To watch another product, edit **Choose a product**. Set `url` and `product` to the page and the exact item name. Set `rowSelector` to the repeating element, then `nameSelector` and `priceSelector` to fields inside it. Narrow the row selector if more than 100 products match.

Each successful extraction costs one credit. Reordering the page leaves the price history intact. Changing the page or product starts a new history. A missing price, a duplicate or missing name, an incomplete list or a failed request stops the run and preserves the last good value. Check **Executions** for failures. A change in the way the price is written also counts as a change.

## [Turn a JSON invoice into a PDF](invoice-to-pdf.json)

1. In **Receive the invoice**, select a **Header Auth** credential. Set the name to `X-Invoice-Key` and choose a secret for the webhook.
2. In **Make the PDF**, select a **Bearer Auth** credential with a separate [Toolbox for Agents key](https://toolboxforagents.com/docs/keys).
3. Publish the workflow. Set `INVOICE_URL` to the webhook's production URL and `INVOICE_KEY` to the webhook secret in your shell. From the folder containing [invoice.json](invoice.json), run this command.

```shell
curl -fsS "$INVOICE_URL" -H "X-Invoice-Key: $INVOICE_KEY" --json @invoice.json -o invoice.pdf
```

Open `invoice.pdf`. The two line items and 8.5% tax bring the total to $2,896.95. See the [invoice template](https://toolboxforagents.com/docs/templates) for the other fields. Each PDF costs one credit, including repeat requests.

An unauthenticated request gets HTTP 403. HTTP 422 means the workflow rejected the input before calling the PDF service. Supply names in `seller.name` and `customer.name`, plus at least one item with a description and a numeric `unit_price`. Quantity defaults to one. If you send it, use a positive number.

The invoice goes to your n8n instance and Toolbox for Agents. Check your n8n execution history settings before sending personal data.

Tested with n8n 3.7.9 and 2.50.23.
