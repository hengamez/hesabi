CREATE TABLE "bootstrap_claim" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
