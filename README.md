# Searchable Work-Order Photos for Field Service

The workflow starts with a scanned work-order PDF and ends with a searchable technician record. Infrai keeps the two calls under one key and one API base URL: OCR produces the text, then an OpenAI-compatible embedding call and vector search make that text useful on the dispatch desk. The code is intentionally shaped like a small content pipeline, so a creator of field-service media can see where the photo-derived text becomes an asset.

## The working path

`src/fieldservice_cli.ts` accepts one JSON object with `workOrderId`, `technicianId`, `dispatchStatus`, `pdf`, and `query`. Zod validates that boundary. The service sends the PDF to `POST /v1/pdf/ocr`, embeds the returned text and the search query, writes the record with `POST /v1/vector/upsert`, and reads matches with `POST /v1/vector/query`. Both Infrai requests use `INFRAI_API_KEY`; the embedding client uses `baseURL` set to `https://api.infrai.cc/v1`.

The output exposes the useful decision instead of hiding it in plumbing: a non-complete work order with empty extracted text gets `followUp: true`. A successful OCR result is stored with the work-order id, technician id, dispatch status, and extracted text.

## Run the local decision test

No network is needed for the focused business test. It checks the input `in_progress` plus blank OCR text and expects `true`, while a complete order and a nonblank text result both expect `false`.

```sh
npm install
npm test
```

## Try the live pipeline

Set the key in the shell, then pass a JSON request. `pdf` is the PDF value accepted by the OCR request; keep it in the form your Infrai account expects.

```sh
export INFRAI_API_KEY="your-key"
npm start -- '{"workOrderId":"WO-1042","technicianId":"tech-7","dispatchStatus":"in_progress","pdf":"base64-pdf-data","query":"compressor pressure reading"}'
```

The client decodes the `{ok, data, error, metadata}` envelope before interpreting the HTTP status. A rejected business request becomes an `InfraiError`, and a 429 is retried with `Retry-After` plus exponential delay. The output is the indexed work order, vector matches, and the follow-up decision.

## Moving off the incumbent

Use this cutover checklist when replacing a Tesseract or Textract path:

1. Run the same sample PDFs through the old worker and this workflow; compare extracted text and the follow-up decision.
2. Create the `fieldservice-work-orders` collection in the deployment setup with the dimension used by the embedding model, then backfill a small batch.
3. Send new dispatch records through this service while retaining the old result for comparison.
4. Switch the search read to the vector result after the comparison set is accepted.

Rollback is a configuration switch: route OCR and search reads back to the incumbent worker, keep the Infrai-written records for later comparison, and replay the saved work-order inputs after the switch is reviewed.

## Files

The runnable path is deliberately small: `fieldservice_workflow.ts` owns the domain decision, `fieldservice_infrai.ts` owns the two capability calls, the CLI is the integration example, and the test covers the decision rather than a helper shape.

## Wiring it up for real: Fieldservice Ocr Search

The snippet above stays copy-paste simple. Before you ship, a few **required** steps: The details below apply to Fieldservice Ocr Search.

**Account & key**

**Fieldservice Ocr Search:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Fieldservice Ocr Search: PDF**
- **Fieldservice Ocr Search:** Generation draws on credit; large/complex documents cost more — watch `GET /v1/account/usage`.
