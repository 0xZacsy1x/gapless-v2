ALTER TABLE "assessment_results" ADD COLUMN "anonymous_session_id" varchar(36);
--> statement-breakpoint
CREATE INDEX "assessment_results_anonymous_session_idx" ON "assessment_results" USING btree ("anonymous_session_id");
--> statement-breakpoint
ALTER TABLE "assessment_results" ADD CONSTRAINT "assessment_results_exactly_one_owner" CHECK (("assessment_results"."user_id" IS NOT NULL) <> ("assessment_results"."anonymous_session_id" IS NOT NULL));
