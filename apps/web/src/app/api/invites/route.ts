import { auth } from "@better-dashboard/auth"
import { db } from "@better-dashboard/db"
import { invite, user } from "@better-dashboard/db/schema/auth"
import { and, asc, eq, isNull } from "drizzle-orm"
import { headers } from "next/headers"
import { NextResponse } from "next/server"

type CreateInviteBody = {
  email?: string
}

function normalizeEmail(email?: string) {
  return (email || "").trim().toLowerCase()
}

export async function GET() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (session.user.role !== "eboard") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const invites = await db
    .select({
      id: invite.id,
      email: invite.email,
      userId: invite.userId,
      invitedBy: invite.invitedBy,
      acceptedAt: invite.acceptedAt,
      createdAt: invite.createdAt,
      userName: user.name,
    })
    .from(invite)
    .leftJoin(user, eq(user.id, invite.userId))
    .orderBy(asc(invite.email))

  return NextResponse.json({ invites })
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (session.user.role !== "eboard") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  let body: CreateInviteBody
  try {
    body = (await request.json()) as CreateInviteBody
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }

  const email = normalizeEmail(body.email)
  if (!email) {
    return NextResponse.json({ error: "Email is required" }, { status: 400 })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 })
  }

  const [existingInvite] = await db
    .select({ id: invite.id })
    .from(invite)
    .where(eq(invite.email, email))
    .limit(1)

  if (existingInvite) {
    return NextResponse.json({ error: "Invite already exists for this email" }, { status: 400 })
  }

  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1)

  const created = await db.transaction(async (tx) => {
    const [newInvite] = await tx
      .insert(invite)
      .values({
        email,
        userId: existingUser?.id || null,
        invitedBy: session.user.id,
        acceptedAt: existingUser?.id ? new Date() : null,
      })
      .returning({
        id: invite.id,
        email: invite.email,
        userId: invite.userId,
        invitedBy: invite.invitedBy,
        acceptedAt: invite.acceptedAt,
        createdAt: invite.createdAt,
      })

    if (existingUser?.id) {
      await tx
        .update(user)
        .set({ inviteId: newInvite.id })
        .where(and(eq(user.id, existingUser.id), isNull(user.inviteId)))
    }

    return newInvite
  })

  return NextResponse.json({ invite: created }, { status: 201 })
}
