import { auth } from "@better-dashboard/auth"
import { db } from "@better-dashboard/db"
import { invite, user } from "@better-dashboard/db/schema/auth"
import { env } from "@better-dashboard/env/server"
import { teamMembers, teams } from "@better-dashboard/db/schema/teams"
import { eq } from "drizzle-orm"
import { headers } from "next/headers"
import { NextResponse } from "next/server"

type RouteContext = {
  params: Promise<{
    id: string
  }>
}

type UpdateRoleBody = {
  role?: "member" | "eboard"
}

const envEboardEmails = new Set(
  (env.EBOARD_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
)

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (session.user.role !== "eboard") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await context.params
  if (id === session.user.id) {
    return NextResponse.json({ error: "You cannot remove yourself." }, { status: 400 })
  }

  const [targetUser] = await db
    .select({
      id: user.id,
      email: user.email,
      inviteId: user.inviteId,
    })
    .from(user)
    .where(eq(user.id, id))
    .limit(1)

  if (!targetUser) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 })
  }

  let inviteIdToDelete = targetUser.inviteId
  if (!inviteIdToDelete) {
    const [matchingInvite] = await db
      .select({ id: invite.id })
      .from(invite)
      .where(eq(invite.email, targetUser.email))
      .limit(1)
    inviteIdToDelete = matchingInvite?.id ?? null
  }

  await db
    .update(user)
    .set({ inviteId: null })
    .where(eq(user.id, targetUser.id))

  if (inviteIdToDelete) {
    await db.delete(invite).where(eq(invite.id, inviteIdToDelete))
  }

  await db.delete(teamMembers).where(eq(teamMembers.userId, targetUser.id))
  await db.update(teams).set({ leadId: null }).where(eq(teams.leadId, targetUser.id))

  const [deleted] = await db
    .delete(user)
    .where(eq(user.id, targetUser.id))
    .returning({ id: user.id })

  if (!deleted) {
    return NextResponse.json({ error: "Failed to delete member" }, { status: 500 })
  }

  return NextResponse.json({
    ok: true,
    removedInvite: Boolean(inviteIdToDelete),
    deletedUser: true,
  })
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (session.user.role !== "eboard") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await context.params
  if (id === session.user.id) {
    return NextResponse.json({ error: "You cannot change your own role." }, { status: 400 })
  }

  let body: UpdateRoleBody
  try {
    body = (await request.json()) as UpdateRoleBody
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }

  const nextRole = body.role
  if (nextRole !== "member" && nextRole !== "eboard") {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 })
  }

  const [targetUser] = await db
    .select({
      id: user.id,
      email: user.email,
      role: user.role,
    })
    .from(user)
    .where(eq(user.id, id))
    .limit(1)

  if (!targetUser) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 })
  }

  if (targetUser.role === nextRole) {
    return NextResponse.json({ ok: true, unchanged: true, role: targetUser.role })
  }

  if (
    targetUser.role === "eboard" &&
    nextRole === "member" &&
    envEboardEmails.has(targetUser.email.toLowerCase())
  ) {
    return NextResponse.json(
      { error: "Cannot demote eboard users configured in EBOARD_EMAILS." },
      { status: 400 }
    )
  }

  const [updated] = await db
    .update(user)
    .set({ role: nextRole })
    .where(eq(user.id, targetUser.id))
    .returning({
      id: user.id,
      role: user.role,
    })

  return NextResponse.json({ ok: true, user: updated })
}
