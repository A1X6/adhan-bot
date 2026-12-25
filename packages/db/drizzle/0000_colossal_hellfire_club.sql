CREATE TABLE IF NOT EXISTS "guilds" (
	"guild_id" text PRIMARY KEY NOT NULL,
	"guild_name" text,
	"guild_icon" text,
	"city" text,
	"country" text,
	"timezone" text,
	"method" integer DEFAULT 5,
	"alert_channel_id" text,
	"adhan_urls" jsonb DEFAULT '{"Fajr":"https://cdn.aladhan.com/audio/adhans/a1.mp3","Dhuhr":"https://cdn.aladhan.com/audio/adhans/a4.mp3","Asr":"https://cdn.aladhan.com/audio/adhans/a4.mp3","Maghrib":"https://cdn.aladhan.com/audio/adhans/a7.mp3","Isha":"https://cdn.aladhan.com/audio/adhans/a9.mp3"}'::jsonb,
	"configured_by" text,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user_configs" (
	"discord_id" text PRIMARY KEY NOT NULL,
	"city" text,
	"country" text,
	"timezone" text,
	"method" integer DEFAULT 5,
	"enabled" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "users" (
	"discord_id" text PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"avatar" text,
	"email" text,
	"admin_guild_ids" text[] DEFAULT '{}',
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
