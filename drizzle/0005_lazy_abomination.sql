CREATE TABLE "assessment_result_feedback" (
	"id" text PRIMARY KEY NOT NULL,
	"assessment_result_id" text NOT NULL,
	"assessment_type" text NOT NULL,
	"questionnaire_version" integer NOT NULL,
	"assessment_version" text,
	"rating" integer NOT NULL,
	"reasons" text[] NOT NULL,
	"other_text" text,
	"user_id" text,
	"anonymous_session_id" varchar(36),
	"access_context" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "assessment_feedback_exactly_one_owner" CHECK (("assessment_result_feedback"."user_id" IS NOT NULL) <> ("assessment_result_feedback"."anonymous_session_id" IS NOT NULL)),
	CONSTRAINT "assessment_feedback_type_check" CHECK ("assessment_result_feedback"."assessment_type" IN ('interest', 'skill_gap')),
	CONSTRAINT "assessment_feedback_rating_check" CHECK ("assessment_result_feedback"."rating" BETWEEN 1 AND 6),
	CONSTRAINT "assessment_feedback_access_context_check" CHECK ("assessment_result_feedback"."access_context" IN ('free_preview', 'paid_report', 'dev_preview'))
);
--> statement-breakpoint
ALTER TABLE "assessment_result_feedback" ADD CONSTRAINT "assessment_result_feedback_assessment_result_id_assessment_results_id_fk" FOREIGN KEY ("assessment_result_id") REFERENCES "public"."assessment_results"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_result_feedback" ADD CONSTRAINT "assessment_result_feedback_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "assessment_feedback_result_idx" ON "assessment_result_feedback" USING btree ("assessment_result_id");--> statement-breakpoint
CREATE INDEX "assessment_feedback_user_idx" ON "assessment_result_feedback" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "assessment_feedback_anonymous_session_idx" ON "assessment_result_feedback" USING btree ("anonymous_session_id");--> statement-breakpoint
CREATE UNIQUE INDEX "assessment_feedback_user_unique" ON "assessment_result_feedback" USING btree ("user_id","assessment_result_id","assessment_type","questionnaire_version") WHERE "assessment_result_feedback"."user_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "assessment_feedback_anonymous_unique" ON "assessment_result_feedback" USING btree ("anonymous_session_id","assessment_result_id","assessment_type","questionnaire_version") WHERE "assessment_result_feedback"."anonymous_session_id" IS NOT NULL;