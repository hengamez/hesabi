# YouX Finance accounting design review

**Status:** proposal for product-owner review only. Nothing in this document is an active chart, ledger mapping, tax rule, or posting policy. Current transaction approval does not create journal entries.

## Proposed minimum chart of accounts

| Code | Proposed account | Type | Notes |
| --- | --- | --- | --- |
| 1000 | Cash on hand | Asset | Use only after a cash account is configured and opening balance/date verified. |
| 1010 | Bank accounts | Asset | One subaccount per verified company bank account. |
| 1100 | Accounts receivable | Asset | Customer balances recognized under an approved receivable workflow. |
| 1200 | Prepaid expenses | Asset | Requires explicit prepaid classification and an approved recognition schedule. |
| 2000 | Accounts payable | Liability | Vendor balances for approved payable workflows. |
| 2100 | Due to founders/partners | Liability | Candidate for founder-paid company costs classified as repayable. |
| 2200 | Taxes payable | Liability | No tax posting until a separate Iranian tax review approves accounts and rules. |
| 3000 | Capital contributions | Equity | Only when funding is explicitly classified as capital contribution. |
| 3100 | Retained earnings / accumulated result | Equity | Period-close/opening treatment needs approval. |
| 4000 | Service income | Income | Candidate for delivered services. |
| 4900 | Other income | Income | Requires explicit category selection. |
| 5000 | Hosting and infrastructure | Expense | Candidate mapping for server and infrastructure costs. |
| 5010 | Domains and subscriptions | Expense | Candidate mapping for domain and recurring services. |
| 5020 | Software and tools | Expense | Candidate mapping for software. |
| 5030 | Product development | Expense | Candidate mapping for product work. |
| 5040 | Design and content | Expense | Candidate mapping for design/content. |
| 5050 | Office rent | Expense | Candidate mapping for rent. |
| 5060 | Marketing | Expense | Candidate mapping for marketing. |
| 5070 | Professional services | Expense | Candidate mapping for professional services. |
| 5080 | Bank fees | Expense | Candidate mapping for bank fees. |
| 5090 | Taxes and legal expenses | Expense | Must not imply a tax treatment or deductibility rule. |
| 5190 | Other expenses | Expense | Fallback category, not an automatic resolution of uncertainty. |

No opening-balance offset is proposed yet. It must not be used to make an unbalanced initial ledger look complete.

## Candidate transaction mappings to review

| User action | Candidate accounting meaning | Unresolved approval point |
| --- | --- | --- |
| Expense received, not yet paid | Expense category / Accounts payable | Confirm whether all expense drafts represent incurred costs and whether a vendor contact is required. |
| Expense paid from a company account | Expense category / selected cash or bank account | Requires an actual account selection and transaction date for settlement. |
| Company expense paid personally by founder | Expense category / Due to founders/partners | Confirm whether the product should create a repayable balance by default after the user explicitly selects “paid personally,” and how this differs from capital contribution. |
| Income earned, not yet received | Accounts receivable / Service income or selected income category | Confirm recognition and customer workflow; preserve recognition date separately from receipt date. |
| Income received into company account | Selected cash or bank account / Service income | Requires account selection and explicit settlement. |
| Founder funding classified as loan | Selected cash/bank / Due to founders/partners | Loan classification is already required from the user; loan terms, interest, and due dates remain unspecified and must not be invented. |
| Founder funding classified as capital contribution | Selected cash/bank / Capital contributions | Confirm whether ownership allocation/equity metadata is needed. |
| Payment or receipt not linked to an existing item | No journal until linked or explicitly classified | Decide supported classification and matching workflow. |
| Refund | No journal until linked and original treatment reviewed | Decide partial refunds, fees, and unmatched refunds. |
| Transfer | Cash/bank account A / cash/bank account B | Requires both accounts and transfer-fee treatment. |
| Prepaid or multi-period item | Prepaid expenses until schedule approved | Decide how schedules are entered and how recognition periods are closed. |

## Controls proposed regardless of account mapping

- Every posted journal entry must balance in integer Rials.
- Approval of a transaction draft remains distinct from ledger posting.
- A posted entry is append-only. Correction uses a reversing entry plus a replacement entry, with links and actor/time audit history.
- Project allocations must sum to exactly 10,000 basis points before a project report includes the transaction. Unknown allocation remains unknown.
- Tax/VAT accounts, rates, filing periods, deductibility, and legal compliance claims are excluded pending a separate qualified review.
- No journal posts until required account, contact, funding, settlement, and allocation choices are explicitly resolved.

## Decisions needed before the posting engine

1. Approve or revise the minimum chart and the proposed category-to-expense-account mapping.
2. Confirm the founder-paid expense rule: should explicit “پرداخت شخصی مؤسس” create a repayable company balance, and should the UI offer a separate “آورده سرمایه‌ای” path?
3. Confirm whether income/expense recognition can be posted without a contact, and whether due dates are required for payables/receivables.
4. Choose how unmatched payments, receipts, refunds, and transfer accounts are classified and which ones can be posted.
5. Decide opening-balance counterpart treatment and fiscal-year close/retained-earnings process.

Until these are confirmed, implement only neutral transaction capture and validation; do not create accounts or journal mappings from this proposal.
