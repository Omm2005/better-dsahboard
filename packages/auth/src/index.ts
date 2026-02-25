import { db } from "@better-dashboard/db";
import * as schema from "@better-dashboard/db/schema/auth";
import { env } from "@better-dashboard/env/server";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { and, eq, isNull } from "drizzle-orm";
import { ac, roles } from "./permissions";

const eboardEmails = new Set(
  (env.EBOARD_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",

    schema: schema,
  }),
  databaseHooks: {
    user: {
      create: {
        async before(user) {
          const email = typeof user.email === "string" ? user.email.toLowerCase() : "";
          if (!email) {
            throw new Error("INVALID_EMAIL");
          }

          const isEboardEmail = eboardEmails.has(email);

          return {
            data: {
              email,
              role: isEboardEmail ? "eboard" : "member",
            },
          };
        },
        async after(user) {
          const email = typeof user.email === "string" ? user.email.toLowerCase() : "";
          if (!email) return;
          const isEboardEmail = eboardEmails.has(email);

          const [matchingInvite] = await db
            .select({
              id: schema.invite.id,
              userId: schema.invite.userId,
            })
            .from(schema.invite)
            .where(eq(schema.invite.email, email))
            .limit(1);

          let inviteId = matchingInvite?.id ?? null;
          let inviteUserId = matchingInvite?.userId ?? null;

          if (!inviteId && isEboardEmail) {
            const [createdInvite] = await db
              .insert(schema.invite)
              .values({
                email,
                note: "Env Eboard Invite",
                userId: user.id,
                acceptedAt: new Date(),
              })
              .returning({
                id: schema.invite.id,
                userId: schema.invite.userId,
              });
            inviteId = createdInvite?.id ?? null;
            inviteUserId = createdInvite?.userId ?? null;
          }

          if (!inviteId) return;

          await db
            .update(schema.user)
            .set({
              inviteId,
            })
            .where(and(eq(schema.user.id, user.id), isNull(schema.user.inviteId)));

          if (!inviteUserId) {
            await db
              .update(schema.invite)
              .set({
                userId: user.id,
                acceptedAt: new Date(),
              })
              .where(eq(schema.invite.id, inviteId));
          }
        },
      },
    },
  },
  trustedOrigins: [env.CORS_ORIGIN],
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },
  plugins: [
    nextCookies(),
    admin({
      defaultRole: "member",
      ac,
      roles,
    }),
  ],
});
