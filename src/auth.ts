import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import { DrizzleAdapter } from "@auth/drizzle-adapter"
// Pastikan path './db' mengarah ke konfigurasi koneksi Drizzle lu yang bener
import { db } from "./db"
import { assessmentResultFeedback, assessmentResults, initialSurveyResponses } from "./db/schema"
import { transactionDb } from "./db/transaction"
import { and, eq, inArray } from "drizzle-orm"
import { clearAnonymousSessionId, readAnonymousSessionId } from "./lib/anonymous-session"
import { mergeFeedbackOnOwnerLink, type ResultFeedbackAccessContext } from "./lib/result-feedback"

import { hasActivePro } from "./lib/payment_service"
import { isUserAdmin } from "./lib/admin"

export const { handlers, signIn, signOut, auth } = NextAuth({
    adapter: DrizzleAdapter(db),
    providers: [
        Google({
            // Ngasih tau TypeScript secara eksplisit biar nggak rewel
            clientId: process.env.AUTH_GOOGLE_ID as string,
            clientSecret: process.env.AUTH_GOOGLE_SECRET as string,
            allowDangerousEmailAccountLinking: true,
        }),
    ],
    callbacks: {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async session({ session, user }: any) {
            if (session.user) {
                const userId = user?.id || session.user.id;
                if (userId) {
                    session.user.id = userId;
                    try {
                        const isPro = await hasActivePro(userId);
                        session.user.isPro = isPro;
                        session.user.tier = isPro ? 'Student Pro' : 'FREE';
                        session.user.isAdmin = isUserAdmin({ ...user, email: session.user.email });
                    } catch (e) {
                        console.error("Error fetching user pro status in session:", e);
                        session.user.isPro = false;
                        session.user.tier = 'FREE';
                        session.user.isAdmin = isUserAdmin({ email: session.user.email });
                    }
                }
            }
            return session;
        },
    },
    events: {
        async signIn({ user }) {
            const anonymousSessionId = await readAnonymousSessionId();
            if (!anonymousSessionId || !user.id) return;

            await transactionDb.transaction(async (tx) => {
                const anonymousRows = await tx.select({ quizType: assessmentResults.quizType })
                    .from(assessmentResults)
                    .where(and(
                        eq(assessmentResults.anonymousSessionId, anonymousSessionId),
                        eq(assessmentResults.isActive, true)
                    ));
                const quizTypes = [...new Set(anonymousRows.map((row) => row.quizType))];
                if (quizTypes.length > 0) {
                    await tx.update(assessmentResults)
                        .set({ isActive: false })
                        .where(and(
                            eq(assessmentResults.userId, user.id!),
                            inArray(assessmentResults.quizType, quizTypes),
                            eq(assessmentResults.isActive, true)
                        ));
                }
                await tx.update(assessmentResults)
                    .set({ userId: user.id, anonymousSessionId: null })
                    .where(eq(assessmentResults.anonymousSessionId, anonymousSessionId));

                const anonymousFeedback = await tx
                    .select({
                        id: assessmentResultFeedback.id,
                        assessmentResultId: assessmentResultFeedback.assessmentResultId,
                        assessmentType: assessmentResultFeedback.assessmentType,
                        questionnaireVersion: assessmentResultFeedback.questionnaireVersion,
                        rating: assessmentResultFeedback.rating,
                        reasons: assessmentResultFeedback.reasons,
                        otherText: assessmentResultFeedback.otherText,
                        accessContext: assessmentResultFeedback.accessContext,
                        updatedAt: assessmentResultFeedback.updatedAt,
                    })
                    .from(assessmentResultFeedback)
                    .where(eq(assessmentResultFeedback.anonymousSessionId, anonymousSessionId));

                for (const feedback of anonymousFeedback) {
                    const conflictingFeedback = await tx.query.assessmentResultFeedback.findFirst({
                        where: and(
                            eq(assessmentResultFeedback.userId, user.id!),
                            eq(assessmentResultFeedback.assessmentResultId, feedback.assessmentResultId),
                            eq(assessmentResultFeedback.assessmentType, feedback.assessmentType),
                            eq(assessmentResultFeedback.questionnaireVersion, feedback.questionnaireVersion)
                        ),
                    });

                    if (conflictingFeedback) {
                        const merged = mergeFeedbackOnOwnerLink(
                            {
                                rating: conflictingFeedback.rating,
                                reasons: conflictingFeedback.reasons,
                                otherText: conflictingFeedback.otherText,
                                accessContext: conflictingFeedback.accessContext as ResultFeedbackAccessContext,
                                updatedAt: conflictingFeedback.updatedAt,
                            },
                            {
                                rating: feedback.rating,
                                reasons: feedback.reasons,
                                otherText: feedback.otherText,
                                accessContext: feedback.accessContext as ResultFeedbackAccessContext,
                                updatedAt: feedback.updatedAt,
                            }
                        );
                        await tx.update(assessmentResultFeedback)
                            .set({
                                rating: merged.rating,
                                reasons: merged.reasons,
                                otherText: merged.otherText,
                                accessContext: merged.accessContext,
                                updatedAt: merged.updatedAt,
                            })
                            .where(eq(assessmentResultFeedback.id, conflictingFeedback.id));
                        await tx.delete(assessmentResultFeedback).where(eq(assessmentResultFeedback.id, feedback.id));
                    } else {
                        await tx.update(assessmentResultFeedback)
                            .set({ userId: user.id, anonymousSessionId: null })
                            .where(eq(assessmentResultFeedback.id, feedback.id));
                    }
                }

                const anonymousSurveys = await tx
                    .select({
                        id: initialSurveyResponses.id,
                        quizType: initialSurveyResponses.quizType,
                        status: initialSurveyResponses.status,
                    })
                    .from(initialSurveyResponses)
                    .where(eq(initialSurveyResponses.anonymousSessionId, anonymousSessionId));

                for (const survey of anonymousSurveys) {
                    if (survey.status === 'draft') {
                        const conflictingDraft = await tx
                            .select({ id: initialSurveyResponses.id })
                            .from(initialSurveyResponses)
                            .where(and(
                                eq(initialSurveyResponses.userId, user.id!),
                                eq(initialSurveyResponses.quizType, survey.quizType),
                                eq(initialSurveyResponses.status, 'draft')
                            ))
                            .limit(1);
                        if (conflictingDraft.length > 0) {
                            await tx.delete(initialSurveyResponses).where(eq(initialSurveyResponses.id, survey.id));
                            continue;
                        }
                    }
                    await tx.update(initialSurveyResponses)
                        .set({ userId: user.id, anonymousSessionId: null })
                        .where(eq(initialSurveyResponses.id, survey.id));
                }
            });
            await clearAnonymousSessionId();
        },
    },
    session: {
        strategy: "database", // Gunakan database strategy (karena Drizzle Adapter)
        maxAge: 24 * 60 * 60, // 24 jam dalam detik
    },
})
