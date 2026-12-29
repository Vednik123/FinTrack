# FinTrack Backend API

## Base URL and local setup

The development API defaults to `http://localhost:8080`. PostgreSQL is configured
with `DB_USERNAME`, `DB_PASSWORD`, and `DB_JDBC_URL`. The checked-in root
`.env.example` supplies the `POSTGRES_*` values used by Compose; it is not loaded
automatically by Maven. In PowerShell, load those values without printing the
password and export the datasource variables before starting Quarkus:

```powershell
$settings = @{}
foreach ($line in Get-Content -LiteralPath '..\.env') {
    if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
        $settings[$matches[1]] = $matches[2].Trim().Trim('"').Trim("'")
    }
}
$env:DB_USERNAME = $settings['POSTGRES_USER']
$env:DB_PASSWORD = $settings['POSTGRES_PASSWORD']
$env:DB_JDBC_URL = "jdbc:postgresql://localhost:$($settings['POSTGRES_PORT'])/$($settings['POSTGRES_DB'])"
$env:FINTRACK_UPLOAD_DIRECTORY = (Join-Path (Get-Location) 'uploads')
mvn quarkus:dev
```

For the local React development server, dev mode allows the configured
`FRONTEND_ORIGIN`, defaulting to `http://localhost:5173`. CORS is not enabled
globally for production; configure an explicit production origin before enabling
it there. Do not use wildcard origins with credentials.

## Headers and response conventions

- JSON requests use `Content-Type: application/json` and `Accept: application/json`.
- Multipart requests use `multipart/form-data`; the HTTP client must generate the
  boundary.
- Identifiers are UUIDs.
- Errors use `ErrorResponse`:

```json
{
  "timestamp": "2026-10-01T12:00:00Z",
  "status": 404,
  "error": "Resource Not Found",
  "message": "Reconciliation job not found",
  "path": "/api/jobs/..."
}
```

Unexpected server failures return a generic 500 message. Stack traces,
filesystem paths, and storage keys are not included in API responses.

## API discovery

- Health: `GET /q/health`
- OpenAPI JSON: `GET /q/openapi?format=json`
- Swagger UI: `GET /q/swagger-ui/`

## Enums

- `JobStatus`: `QUEUED`, `PROCESSING`, `COMPLETED`, `FAILED`
- `FileType` and `TransactionType`: `BANK`, `INTERNAL`
- `FileStatus`: `UPLOADED`, `VALIDATING`, `VALIDATED`, `INVALID`, `PROCESSING`,
  `PROCESSED`
- `ReconciliationStatus`: `MATCHED`, `AMOUNT_MISMATCH`, `DATE_MISMATCH`,
  `MISSING_IN_BANK`, `MISSING_IN_INTERNAL`, `DUPLICATE`, `REVIEW_REQUIRED`

## Jobs

### `POST /api/jobs`

Create a queued job.

```json
{"jobName":"October close"}
```

Returns `201` and a `JobResponse`.

### `GET /api/jobs`

List jobs. Optional `status` filters by `JobStatus`.

### `GET /api/jobs/{jobId}`

Get a job by UUID. Missing jobs return `404`.

### `POST /api/reconciliation/{jobId}/start`

Run reconciliation synchronously. The job must be queued and have at least one
processed file of each type. Pending uploads prevent start; invalid files are
excluded and can be replaced by uploading a corrected file. A repeated start
returns `409`.

### `GET /api/reconciliation/{jobId}/statistics`

Returns job status and source-transaction totals, plus persisted result-row
counts by reconciliation status.

`totalTransactions` is the number of imported source records across both sides.
`matchedTransactions` counts source records in matched pairs (two per `MATCHED`
result). `discrepancyCount` counts source records not in matched pairs.
Therefore `matchedTransactions + discrepancyCount == totalTransactions`.
`resultCounts` counts result rows, so it is not expected to sum to the source
transaction total.

## Files

### `POST /api/jobs/{jobId}/files/upload`

Upload the actual CSV bytes and a source type using multipart fields:

- `file`: non-empty file whose filename ends in `.csv`
- `fileType`: `BANK` or `INTERNAL`

The job must be `QUEUED`. The maximum file size defaults to 25 MiB and is
configurable with `FINTRACK_UPLOAD_MAX_FILE_SIZE_BYTES`. The request-body limit
defaults to 27 MiB to allow multipart overhead; if increasing the file limit,
also raise `FINTRACK_UPLOAD_MAX_REQUEST_SIZE`.

Returns `201` and `UploadedFileResponse`:

```json
{
  "id": "00000000-0000-0000-0000-000000000000",
  "originalFileName": "bank.csv",
  "fileType": "BANK",
  "fileStatus": "UPLOADED",
  "fileSize": 123,
  "uploadedAt": "2026-10-01T12:00:00"
}
```

Files are stored locally under the configured `FINTRACK_UPLOAD_DIRECTORY`
(default `uploads`, relative to the backend process working directory) using a
generated UUID filename. The original name is metadata only. The storage key and
absolute path are never returned.

PowerShell example (run after starting Quarkus and setting up PostgreSQL):

```powershell
$baseUrl = 'http://localhost:8080'
$job = Invoke-RestMethod `
    -Uri "$baseUrl/api/jobs" `
    -Method Post `
    -ContentType 'application/json' `
    -Body (@{ jobName = 'October close' } | ConvertTo-Json)
$jobId = $job.id

$filePath = (Resolve-Path '.\src\test\resources\samples\bank.csv').Path
$uploadJson = & curl.exe -sS `
    -F 'fileType=BANK' `
    -F "file=@$filePath;type=text/csv" `
    "$baseUrl/api/jobs/$jobId/files/upload"
$uploadedFile = $uploadJson | ConvertFrom-Json
$fileId = $uploadedFile.id

Invoke-RestMethod -Uri "$baseUrl/api/files/$fileId"

$internalPath = (Resolve-Path '.\src\test\resources\samples\internal.csv').Path
$internalUploadJson = & curl.exe -sS `
    -F 'fileType=INTERNAL' `
    -F "file=@$internalPath;type=text/csv" `
    "$baseUrl/api/jobs/$jobId/files/upload"
$internalFileId = ($internalUploadJson | ConvertFrom-Json).id

Invoke-RestMethod -Uri "$baseUrl/api/files/$fileId/validate" -Method Post
Invoke-RestMethod -Uri "$baseUrl/api/files/$internalFileId/validate" -Method Post
Invoke-RestMethod -Uri "$baseUrl/api/reconciliation/$jobId/start" -Method Post
```

The sample files are under `src/test/resources/samples/`.

### `POST /api/jobs/{jobId}/files`

Legacy metadata-only registration endpoint. It remains available and returns
`201`, but it does not store CSV bytes and cannot be validated/imported. Use the
multipart endpoint for the reconciliation workflow.
Manually registered transactions may be attached to metadata-only files, but
these files do not satisfy the requirement for at least one processed CSV on
each side.

### `GET /api/jobs/{jobId}/files[?type=BANK|INTERNAL]`

List file metadata for a job, optionally filtered by type.

### `GET /api/files/{fileId}`

Get file metadata without storage details.

### `POST /api/files/{fileId}/validate`

Parse, validate, and import an uploaded CSV. Import is all-or-nothing: if any
header or data-row error exists, the file becomes `INVALID` and none of its
transactions are imported. A valid file becomes `PROCESSED`. Repeating the
operation for a file that is no longer `UPLOADED` returns `409`.

The response contains `fileId`, final `status`, `validRecordCount`,
`importedRecordCount`, a summary message, and row-level errors. Invalid CSV
content is reported in this response; it does not partially import valid rows.

### `GET /api/files/{fileId}/status`

Get the persisted validation/import counts, status, and row-level errors.

### CSV format

Required headers are `transactionReference`, `accountNumber`, `amount`,
`currency`, and `transactionDate`; `description` is optional. Header matching is
case-insensitive and ignores punctuation, so for example
`Transaction Reference`, `transaction_reference`, and `transactionReference`
are equivalent. Unknown or duplicate normalized headers are errors.

Files must be UTF-8; a UTF-8 BOM is supported. Quoted CSV fields and commas in
descriptions are supported. Entirely blank records are ignored. Other malformed
records are errors with CSV record numbers (header is record 1). Dates must use
ISO `yyyy-MM-dd`; currency must be three uppercase letters; amount must be a
non-zero decimal representable with at most four fractional digits. Negative
amounts are valid. CSV parsing and validation do not attempt currency conversion.

Example files: [bank.csv](../src/test/resources/samples/bank.csv) and
[internal.csv](../src/test/resources/samples/internal.csv).

## Transactions

### `POST /api/transactions/files/{fileId}`

Legacy/manual transaction registration. The JSON request has
`transactionReference`, `accountNumber`, non-zero `amount`, uppercase
three-letter `currency`, ISO `transactionDate`, optional `description`, and
`transactionType`. The type must match the uploaded file type. This endpoint
does not replace CSV validation/import.

### `GET /api/transactions/{transactionId}`

Get one transaction.

### `GET /api/transactions/files/{fileId}[?type=BANK|INTERNAL]`

List imported transactions for a file, optionally filtered by type. Large
result sets accept optional `limit` (1–500) and zero-based `offset` parameters.
When either is supplied, the JSON array is unchanged and response headers report
`X-Total-Count`, `X-Page-Limit`, and `X-Page-Offset`. Without pagination
parameters, the existing full-list response is preserved.

## Reconciliation results

### `GET /api/reconciliation/{jobId}/results[?status=MATCHED]`

List persisted results, optionally filtered by `ReconciliationStatus`. A result
includes bank and/or internal transaction DTOs, status, amount difference, and
remarks. Optional `limit` (1–500) and zero-based `offset` parameters use the
same response headers as transaction pagination.

Matching is deterministic:

1. A reference repeated on either side is classified as `DUPLICATE`; none of
   those records are automatically matched.
2. A unique reference on each side with a different account or currency is
   `REVIEW_REQUIRED`.
3. With the same unique reference, account, and currency, amount is compared
   using `BigDecimal.compareTo`. A difference is `AMOUNT_MISMATCH`; the reported
   amount is bank minus internal.
4. If amounts agree but dates differ, the result is `DATE_MISMATCH`.
5. If all primary fields agree, the pair is `MATCHED`.
6. One-sided references become `MISSING_IN_INTERNAL` or `MISSING_IN_BANK`.

No transaction is included in more than one result. Results preserve source
transaction values.

## Frontend workflow

1. Create a job and retain its UUID.
2. Upload one or more `BANK` and `INTERNAL` CSV files.
3. Call the validate endpoint for every uploaded file and display its summary
   and row-level errors.
4. Ensure there is at least one processed file for each type and no pending
   uploads, then start reconciliation.
5. Retrieve the job, statistics, and result list; filter results by status as
   needed.

Authentication is not implemented. The frontend must not treat the API as
protected; add an identity provider and agree on an authorization contract
before exposing this service beyond a trusted network.

## PowerShell 7 example

Replace the job ID and file path with an existing queued job and CSV:

```powershell
$jobId = '<QUEUED-JOB-UUID>'
$csvPath = (Resolve-Path -LiteralPath '.\bank.csv').Path
$form = @{
    file = Get-Item -LiteralPath $csvPath
    fileType = 'BANK'
}
$uploaded = Invoke-RestMethod `
    -Uri "http://localhost:8080/api/jobs/$jobId/files/upload" `
    -Method Post `
    -Form $form
$uploaded

Invoke-RestMethod `
    -Uri "http://localhost:8080/api/files/$($uploaded.id)/validate" `
    -Method Post
```

Swagger UI is available at `http://localhost:8080/q/swagger-ui` in dev mode;
the OpenAPI document is at `http://localhost:8080/q/openapi`.
