import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import { DrizzleAdapter } from "@auth/drizzle-adapter"
// Pastikan path './db' mengarah ke konfigurasi koneksi Drizzle lu yang bener
import { db } from "./db"
import { assessmentResults } from "./db/schema"
import { transactionDb } from "./db/transaction"
import { and, eq, inArray } from "drizzle-orm"
import { clearAnonymousSessionId, readAnonymousSessionId } from "./lib/anonymous-session"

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
            });
            await clearAnonymousSessionId();
        },
    },
    session: {
        strategy: "database", // Gunakan database strategy (karena Drizzle Adapter)
        maxAge: 24 * 60 * 60, // 24 jam dalam detik
    },
})
