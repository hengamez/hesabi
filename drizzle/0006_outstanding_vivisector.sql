CREATE TABLE "financial_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"kind" varchar(16) NOT NULL,
	"name" text NOT NULL,
	"bank_name" text,
	"identifier_last_four" varchar(4),
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "financial_accounts_kind_ck" CHECK ("financial_accounts"."kind" IN ('cash', 'bank')),
	CONSTRAINT "financial_accounts_last_four_ck" CHECK ("financial_accounts"."identifier_last_four" IS NULL OR "financial_accounts"."identifier_last_four" ~ '^[0-9]{4}$')
);
--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "source_financial_account_id" uuid;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "destination_financial_account_id" uuid;--> statement-breakpoint
ALTER TABLE "financial_accounts" ADD CONSTRAINT "financial_accounts_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "financial_accounts_company_name_uq" ON "financial_accounts" USING btree ("company_id","name");--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_source_financial_account_id_financial_accounts_id_fk" FOREIGN KEY ("source_financial_account_id") REFERENCES "public"."financial_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_destination_financial_account_id_financial_accounts_id_fk" FOREIGN KEY ("destination_financial_account_id") REFERENCES "public"."financial_accounts"("id") ON DELETE restrict ON UPDATE no action;