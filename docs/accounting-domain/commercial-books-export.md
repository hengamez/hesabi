# Commercial books export and validation design

Research boundary: the signed-in [electronic commercial-books portal](https://dafater-tejari.tax.gov.ir/) was not inspected. Exact form fields, official account catalog, accepted file delimiter/template, deadline, preview behavior, validation messages and receipt state are unknown. Do not implement a guessed upload format.

## Legal/operational starting point

Seventh Development Plan Act art. 4(c) directs electronic sealing/operation of commercial books, and INTA circular 200/1733/ص dated 1404/02/02 announced public operation of the electronic books system. This establishes a relevant official workflow, but not that every company/financial year is on the same submission path. Verify the current regulation under Direct Taxes Act art. 95 and each company's electronic sealing status. Sources: [official portal](https://dafater-tejari.tax.gov.ir/), [INTA regulation portal](https://regulation.tax.gov.ir/), [indexed circular copy](https://www.atiyehnegarbardia.com/wp-content/uploads/2025/05/%D8%A8%D8%AE%D8%B4%D9%86%D8%A7%D9%85%D9%87-%D8%A2%D8%BA%D8%A7%D8%B2-%D9%81%D8%B9%D8%A7%D9%84%DB%8C%D8%AA-%D8%B3%D8%A7%D9%85%D8%A7%D9%86%D9%87-%D8%AF%D9%81%D8%A7%D8%AA%D8%B1-%D8%AA%D8%AC%D8%A7%D8%B1%DB%8C-%D8%A7%D9%84%DA%A9%D8%AA%D8%B1%D9%88%D9%86%DB%8C%DA%A9%DB%8C.pdf).

## Decoupled export module

Keep the ledger provider-neutral. Build a versioned adapter only after official schema is obtained:

1. Select company, verified financial period, date range and export schema version.
2. Export posted journal records only; show pending/draft counts separately, never silently include them.
3. Map internal leaf accounts to official titles/codes through a reviewed, effective-dated table.
4. Validate period, dates, sequence, party/description requirements, debit/credit signs, totals, opening/closing treatment, duplicate source records and unmapped accounts.
5. Produce a preview with row-level errors/warnings, source transaction, account mapping and totals. User confirms a local export file creation; the application does not submit it.
6. Write file plus manifest containing schema version, period, row count, totals, timestamp, application/migration versions, SHA-256 and mapping version.
7. If the user later uploads it manually, allow a separate recorded submission receipt and error file import; do not automatically access or submit to government portal.

## Candidate internal output contract

Keep a canonical export staging object rather than binding journal schema to spreadsheet labels: `companyTaxIdentity, bookSeal/registrationReference, financialPeriod, entrySequence, entryDate, accountOfficialCode, accountOfficialTitle, subsidiaryPartyCode, description, debitIrr, creditIrr, sourceDocumentReference, sourceJournalId, sourceHash, mappingVersion`. These names are placeholders, **not asserted to match the official file**. The adapter must transform to the exact portal-published template after inspection.

## Submission history data (future)

Only add a `compliance_export_runs` record when export is implemented: export kind/schema version/period, snapshot criteria, created by/time, mapping version, file object/hash, row and total summaries, validation result, and optional manually entered submission receipt/status. Preserve every attempt; retries create a new run. Do not claim acceptance based on successful file generation.

## Required evidence before calling this export compliant

- Current official instructions/template and account catalogue acquired from INTA or portal.
- Confirmation of YouX sealing and period-specific submission obligation/deadline.
- Sample file validated in portal without submitting real data, using an authorized test/nonproduction process.
- Professional review of mapping, opening/closing, party and entry requirements.
- Golden-file tests for encoding (Persian), separators, dates, integer Rial amounts, row ordering, totals and rejected cases.
