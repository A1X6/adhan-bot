CREATE TABLE "prayer_days" (
	"place" text NOT NULL,
	"day" date NOT NULL,
	"times" jsonb NOT NULL,
	CONSTRAINT "prayer_days_place_day_pk" PRIMARY KEY("place","day")
);
--> statement-breakpoint
CREATE TABLE "sent_prayers" (
	"target" text NOT NULL,
	"day" date NOT NULL,
	"prayer" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sent_prayers_target_day_prayer_pk" PRIMARY KEY("target","day","prayer")
);
--> statement-breakpoint
ALTER TABLE "guilds" ALTER COLUMN "adhan_urls" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "guilds" ADD COLUMN "bot_present" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "prayer_days_day_idx" ON "prayer_days" USING btree ("day");--> statement-breakpoint
CREATE INDEX "sent_prayers_day_idx" ON "sent_prayers" USING btree ("day");--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "email";