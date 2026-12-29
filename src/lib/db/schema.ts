import { bigint, boolean, check, date, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid, varchar, type AnyPgColumn } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const companies = pgTable("companies", {
  id: uuid("id").defaultRandom().primaryKey(),
  legalName: text("legal_name").notNull(),
  displayName: text("display_name").notNull(),
  baseCurrency: varchar("base_currency", { length: 3 }).notNull().default("IRR"),
  timezone: text("timezone").notNull().default("Asia/Tehran"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "restrict" }),
  code: varchar("code", { length: 32 }).notNull(),
  nameFa: text("name_fa").notNull(),
  isGeneral: boolean("is_general").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("projects_company_code_uq").on(table.companyId, table.code)]);

// Ledger accounts are deliberately not seeded with policy mappings in Phase 1.
export const accounts = pgTable("accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "restrict" }),
  code: varchar("code", { length: 32 }).notNull(),
  nameFa: text("name_fa").notNull(),
  accountType: varchar("account_type", { length: 24 }).notNull(),
  parentId: uuid("parent_id"),
  active: boolean("active").notNull().default(true),
  isCashAccount: boolean("is_cash_account").notNull().default(false),
}, (table) => [uniqueIndex("accounts_company_code_uq").on(table.companyId, table.code)]);

export const contacts = pgTable("contacts", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "restrict" }),
  contactType: varchar("contact_type", { length: 24 }).notNull(),
  displayName: text("display_name").notNull(),
  email: text("email"),
  phone: text("phone"),
  notes: text("notes"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("contacts_company_name_type_uq").on(table.companyId, table.displayName, table.contactType)]);

// Operational cash/bank register. It intentionally has no opening balance or
// ledger mapping until those are explicitly configured and approved.
export const financialAccounts = pgTable("financial_accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "restrict" }),
  kind: varchar("kind", { length: 16 }).notNull(),
  name: text("name").notNull(),
  bankName: text("bank_name"),
  identifierLastFour: varchar("identifier_last_four", { length: 4 }),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("financial_accounts_company_name_uq").on(table.companyId, table.name),
  check("financial_accounts_kind_ck", sql`${table.kind} IN ('cash', 'bank')`),
  check("financial_accounts_last_four_ck", sql`${table.identifierLastFour} IS NULL OR ${table.identifierLastFour} ~ '^[0-9]{4}$'`),
]);

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "restrict" }),
  nameFa: text("name_fa").notNull(),
  kind: varchar("kind", { length: 16 }).notNull(),
  defaultAccountId: uuid("default_account_id").references(() => accounts.id, { onDelete: "restrict" }),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
}, (table) => [uniqueIndex("categories_company_name_kind_uq").on(table.companyId, table.nameFa, table.kind)]);

export const transactions = pgTable("transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "restrict" }),
  kind: varchar("kind", { length: 24 }).notNull(),
  status: varchar("status", { length: 24 }).notNull().default("draft"),
  recognitionDate: date("recognition_date"),
  amountIrr: bigint("amount_irr", { mode: "bigint" }),
  enteredAmount: text("entered_amount"),
  enteredUnit: varchar("entered_unit", { length: 3 }),
  description: text("description").notNull(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "restrict" }),
  contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "restrict" }),
  counterpartyName: text("counterparty_name"),
  sourceAccountId: uuid("source_account_id").references(() => accounts.id, { onDelete: "restrict" }),
  destinationAccountId: uuid("destination_account_id").references(() => accounts.id, { onDelete: "restrict" }),
  sourceFinancialAccountId: uuid("source_financial_account_id").references(() => financialAccounts.id, { onDelete: "restrict" }),
  destinationFinancialAccountId: uuid("destination_financial_account_id").references(() => financialAccounts.id, { onDelete: "restrict" }),
  paymentStatus: varchar("payment_status", { length: 24 }).notNull().default("unknown"),
  fundingClassification: varchar("funding_classification", { length: 32 }),
  relatedTransactionId: uuid("related_transaction_id").references((): AnyPgColumn => transactions.id, { onDelete: "restrict" }),
  allocationKind: varchar("allocation_kind", { length: 24 }).notNull().default("unknown"),
  source: varchar("source", { length: 24 }).notNull().default("manual"),
  notes: text("notes"),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("transactions_transfer_accounts_distinct_ck", sql`${table.sourceFinancialAccountId} IS NULL OR ${table.destinationFinancialAccountId} IS NULL OR ${table.sourceFinancialAccountId} <> ${table.destinationFinancialAccountId}`),
]);

export const transactionAllocations = pgTable("transaction_allocations", {
  id: uuid("id").defaultRandom().primaryKey(),
  transactionId: uuid("transaction_id").notNull().references(() => transactions.id, { onDelete: "cascade" }),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "restrict" }),
  basisPoints: integer("basis_points").notNull(),
}, (table) => [check("transaction_allocations_basis_points_ck", sql`${table.basisPoints} BETWEEN 1 AND 10000`)]);

export const settlements = pgTable("settlements", {
  id: uuid("id").defaultRandom().primaryKey(),
  transactionId: uuid("transaction_id").notNull().references(() => transactions.id, { onDelete: "restrict" }),
  settlementDate: date("settlement_date").notNull(),
  amountIrr: bigint("amount_irr", { mode: "bigint" }).notNull(),
  direction: varchar("direction", { length: 16 }).notNull(),
  sourceTransactionId: uuid("source_transaction_id").references(() => transactions.id, { onDelete: "restrict" }),
  contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "restrict" }),
  accountId: uuid("account_id").references(() => accounts.id, { onDelete: "restrict" }),
  notes: text("notes"),
}, (table) => [
  uniqueIndex("settlements_source_transaction_uq").on(table.sourceTransactionId),
  check("settlements_amount_positive_ck", sql`${table.amountIrr} > 0`),
  check("settlements_direction_ck", sql`${table.direction} IN ('outflow', 'inflow')`),
]);

export const auditEvents = pgTable("audit_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "restrict" }),
  actorId: text("actor_id").notNull(),
  entityType: varchar("entity_type", { length: 32 }).notNull(),
  entityId: uuid("entity_id").notNull(),
  action: varchar("action", { length: 32 }).notNull(),
  beforeJson: jsonb("before_json"),
  afterJson: jsonb("after_json"),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
});

export const openingBalances = pgTable("opening_balances", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "restrict" }),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "restrict" }),
  amountIrr: bigint("amount_irr", { mode: "bigint" }).notNull(),
  effectiveDate: date("effective_date").notNull(),
  verifiedBy: text("verified_by").notNull(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }).notNull().defaultNow(),
  sourceNote: text("source_note").notNull(),
});

export { account, session, user, verification } from "./auth-schema";

export const documents = pgTable("documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "restrict" }),
  transactionId: uuid("transaction_id").notNull().references(() => transactions.id, { onDelete: "restrict" }),
  storageProvider: varchar("storage_provider", { length: 16 }).notNull(),
  objectKey: text("object_key").notNull().unique(),
  originalName: text("original_name").notNull(),
  mimeType: varchar("mime_type", { length: 120 }).notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  sha256: varchar("sha256", { length: 64 }).notNull(),
  status: varchar("status", { length: 16 }).notNull().default("uploading"),
  uploadedBy: text("uploaded_by").notNull(),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
});

// Singleton claim prevents two first-owner setup requests from racing across server instances.
export const bootstrapClaim = pgTable("bootstrap_claim", {
  id: varchar("id", { length: 16 }).primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
