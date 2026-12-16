CREATE TABLE "office_plan" (
	"id" text PRIMARY KEY NOT NULL,
	"image" "bytea",
	"mime_type" text,
	"width" integer,
	"height" integer,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "office_zones" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"x" double precision NOT NULL,
	"y" double precision NOT NULL,
	"w" double precision NOT NULL,
	"h" double precision NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "desks" ALTER COLUMN "x" SET DATA TYPE double precision;--> statement-breakpoint
ALTER TABLE "desks" ALTER COLUMN "y" SET DATA TYPE double precision;--> statement-breakpoint
ALTER TABLE "desks" DROP COLUMN "zone";