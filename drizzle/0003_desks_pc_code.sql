ALTER TABLE "desks" ADD COLUMN "pc_code" text;--> statement-breakpoint
ALTER TABLE "desks" ADD CONSTRAINT "desks_pc_code_unique" UNIQUE("pc_code");