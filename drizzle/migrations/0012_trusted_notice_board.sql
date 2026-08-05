CREATE TABLE "notice_subscriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"sourceId" integer,
	"category" varchar(64),
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notice_reads" ADD CONSTRAINT "uq_notice_user" UNIQUE("noticeId","userId");--> statement-breakpoint
ALTER TABLE "notice_saves" ADD CONSTRAINT "uq_notice_save" UNIQUE("noticeId","userId");