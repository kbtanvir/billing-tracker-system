DO $$ BEGIN
 CREATE TYPE "public"."pricing_tier" AS ENUM('FREE', 'BASIC', 'PRO', 'ENTERPRISE');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."usage_event_type" AS ENUM('API_CALL', 'STORAGE', 'DATA_TRANSFER', 'COMPUTE', 'TOKENS');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "billing_periods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"start_date" timestamp,
	"end_date" timestamp,
	"total_units" numeric(15, 2),
	"total_tokens" numeric(20, 0),
	"base_fee" numeric(10, 2),
	"overage_fee" numeric(10, 2),
	"total_amount" numeric(10, 2),
	"is_paid" boolean,
	"invoice_id" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "billing_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text,
	"tier" "pricing_tier",
	"description" text,
	"base_fee" numeric(10, 2),
	"included_units" integer,
	"overage_rate" numeric(10, 4),
	"included_tokens" integer DEFAULT 0 NOT NULL,
	"token_overage_per_million" numeric(10, 4) DEFAULT '0' NOT NULL,
	"is_active" boolean,
	CONSTRAINT "billing_plans_tier_unique" UNIQUE("tier")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"jobId" text,
	"status" text DEFAULT 'PENDING',
	"format" text DEFAULT 'PDF',
	"start_date" timestamp,
	"end_date" timestamp,
	"created_at" timestamp DEFAULT now(),
	"completed_at" timestamp,
	"file_path" text,
	"error" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "usage_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"event_id" text NOT NULL,
	"event_type" "usage_event_type" NOT NULL,
	"units" numeric(15, 2) NOT NULL,
	"timestamp" timestamp DEFAULT now(),
	"metadata" jsonb,
	"service_id" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user_usage_summaries" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"current_period_start" timestamp NOT NULL,
	"current_period_end" timestamp NOT NULL,
	"total_units" numeric(15, 2) NOT NULL,
	"total_tokens" numeric(20, 0) DEFAULT '0' NOT NULL,
	"last_updated" timestamp
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text,
	"first_name" text,
	"last_name" text,
	"password" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp,
	"role_id" text,
	"status" text,
	"is_verified" boolean,
	"is_banned" boolean,
	"is_deleted" boolean,
	"fullname" text,
	"customer_id" text,
	"image" varchar(255),
	"current_billing_plan" "pricing_tier",
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "billing_periods" ADD CONSTRAINT "billing_periods_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "reports" ADD CONSTRAINT "reports_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "usage_events" ADD CONSTRAINT "usage_events_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "user_usage_summaries" ADD CONSTRAINT "user_usage_summaries_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "usage_events_user_event_id" ON "usage_events" USING btree ("user_id","event_id");