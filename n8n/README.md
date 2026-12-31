# n8n workflows

Download one of the workflow files below. In n8n, start a blank workflow and choose **⋯ → Import from file**. Each workflow uses built-in nodes. Keep secrets in **Credentials** so they stay out of exported JSON.

## [Get an email when a price changes](watch-a-price.json)

1. In **Read the price**, select a **Bearer Auth** credential with a [Toolbox for Agents key](https://toolboxforagents.com/docs/keys).
2. Run that node. The [sample menu](https://toolboxforagents.com/samples/menu.html) returns `$3.20` for the first espresso. Change `url`, `each` and `fields.price` to match one item on a page you can read. The first match must always be the same item.
3. In **Email the change**, choose an SMTP credential and set the sender and recipient addresses.
4. Publish the workflow. It runs daily at 8 am in the workflow time zone. The first scheduled run saves the price. Each later change triggers an email with both values. Manual runs do not save state.

Each check costs one credit. If the selector finds no price, the run fails and keeps the last good value.

## [Turn a JSON invoice into a PDF](invoice-to-pdf.json)

1. In **Receive the invoice**, select a **Header Auth** credential. Set the name to `X-Invoice-Key` and choose a secret for the webhook.
2. In **Make the PDF**, select a **Bearer Auth** credential with a separate [Toolbox for Agents key](https://toolboxforagents.com/docs/keys).
3. Publish the workflow. Set `INVOICE_URL` to the webhook's production URL and `INVOICE_KEY` to the webhook secret in your shell. From the folder containing [invoice.json](invoice.json), run this command.

```shell
curl -fsS "$INVOICE_URL" -H "X-Invoice-Key: $INVOICE_KEY" --json @invoice.json -o invoice.pdf
```

Open `invoice.pdf`. The two line items and 8.5% tax bring the total to $2,896.95. See the [invoice template](https://toolboxforagents.com/docs/templates) for the other fields. Each PDF costs one credit.

The invoice goes to your n8n instance and Toolbox for Agents. Check your n8n execution history settings before sending personal data.

Tested with n8n 2.50.23.
