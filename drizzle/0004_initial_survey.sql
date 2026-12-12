CREATE TABLE "initial_survey_responses" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"anonymous_session_id" varchar(36),
	"quiz_type" text DEFAULT 'belum_tahu_minat' NOT NULL,
	"survey_version" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"current_step" integer DEFAULT 1 NOT NULL,
	"semester_group" text,
	"major_group" text,
	"major_other" text,
	"career_certainty" text,
	"work_readiness" text,
	"near_term_goal" text,
	"goal_other" text,
	"weekly_learning_time" text,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp,
	"assessment_result_id" text,
	CONSTRAINT "initial_survey_exactly_one_owner" CHECK (("initial_survey_responses"."user_id" IS NOT NULL) <> ("initial_survey_responses"."anonymous_session_id" IS NOT NULL)),
	CONSTRAINT "initial_survey_status_check" CHECK ("initial_survey_responses"."status" IN ('draft', 'completed'))
);
--> statement-breakpoint
ALTER TABLE "initial_survey_responses" ADD CONSTRAINT "initial_survey_responses_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "initial_survey_responses" ADD CONSTRAINT "initial_survey_responses_assessment_result_id_assessment_results_id_fk" FOREIGN KEY ("assessment_result_id") REFERENCES "public"."assessment_results"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "initial_survey_user_idx" ON "initial_survey_responses" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "initial_survey_anonymous_session_idx" ON "initial_survey_responses" USING btree ("anonymous_session_id");--> statement-breakpoint
CREATE INDEX "initial_survey_assessment_result_idx" ON "initial_survey_responses" USING btree ("assessment_result_id");--> statement-breakpoint
CREATE UNIQUE INDEX "initial_survey_draft_user_unique" ON "initial_survey_responses" USING btree ("user_id","quiz_type") WHERE "initial_survey_responses"."status" = 'draft' AND "initial_survey_responses"."user_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "initial_survey_draft_anonymous_unique" ON "initial_survey_responses" USING btree ("anonymous_session_id","quiz_type") WHERE "initial_survey_responses"."status" = 'draft' AND "initial_survey_responses"."anonymous_session_id" IS NOT NULL;