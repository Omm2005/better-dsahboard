import { auth } from "@better-dashboard/auth"
import { db } from "@better-dashboard/db"
import { teamMembers, teams } from "@better-dashboard/db/schema/teams"
import { and, eq } from "drizzle-orm"
import { headers } from "next/headers"
import { NextResponse } from "next/server"

type RouteContext = {
  params: Promise<{
    id: string
    userId: string
  }>
}

type UpdateTeamMemberBody = {
  role?: "lead_ambassador" | "ambassador"
}

async function canManageTeam(teamId: string, currentUserId: string, currentUserRole: string) {
  const isEboard = currentUserRole === "eboard"
  if (isEboard) return { canManage: true as const }

  const [membership] = await db
    .select({
      role: teamMembers.role,
    })
    .from(teamMembers)
    .where(
      and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, currentUserId))
    )
    .limit(1)

  return {
    canManage: membership?.role === "lead_ambassador",
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  
  if(!session.user.role) {
    return NextResponse.json({ error: "Role not passed or invalid" }, { status: 500 })
  }

  const { id: teamId, userId } = await context.params
  const permission = await canManageTeam(teamId, session.user.id, session.user.role)
  if (!permission.canManage) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  if (userId === session.user.id) {
    return NextResponse.json(
      { error: "You cannot change your own role in this team" },
      { status: 400 }
    )
  }

  let body: UpdateTeamMemberBody
  try {
    body = (await request.json()) as UpdateTeamMemberBody
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }

  const nextRole = body.role
  if (nextRole !== "lead_ambassador" && nextRole !== "ambassador") {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 })
  }

  const [targetMember] = await db
    .select({ role: teamMembers.role })
    .from(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)))
    .limit(1)

  if (!targetMember) {
    return NextResponse.json({ error: "Team member not found" }, { status: 404 })
  }

  if (targetMember.role === nextRole) {
    return NextResponse.json({ ok: true })
  }

  if (targetMember.role === "lead_ambassador" && nextRole === "ambassador") {
    const leadMembers = await db
      .select({ userId: teamMembers.userId })
      .from(teamMembers)
      .where(
        and(eq(teamMembers.teamId, teamId), eq(teamMembers.role, "lead_ambassador"))
      )

    if (leadMembers.length <= 1) {
      return NextResponse.json(
        { error: "A team must have at least one lead ambassador" },
        { status: 400 }
      )
    }
  }

  await db.update(teamMembers)
    .set({ role: nextRole })
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)))

  if (nextRole === "lead_ambassador") {
    await db.update(teams).set({ leadId: userId }).where(eq(teams.id, teamId))
  } else {
    const [team] = await db
      .select({ leadId: teams.leadId })
      .from(teams)
      .where(eq(teams.id, teamId))
      .limit(1)

    if (team?.leadId === userId) {
      const [newLead] = await db
        .select({ userId: teamMembers.userId })
        .from(teamMembers)
        .where(
          and(
            eq(teamMembers.teamId, teamId),
            eq(teamMembers.role, "lead_ambassador")
          )
        )
        .limit(1)

      await db
        .update(teams)
        .set({ leadId: newLead?.userId || null })
        .where(eq(teams.id, teamId))
    }
  }

  return NextResponse.json({ ok: true })
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if(!session.user.role) {
    return NextResponse.json({ error: "Role not passed or invalid" }, { status: 500 })
  }

  const { id: teamId, userId } = await context.params
  const permission = await canManageTeam(teamId, session.user.id, session.user.role)
  if (!permission.canManage) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  if (userId === session.user.id) {
    return NextResponse.json(
      { error: "You cannot remove yourself from the team" },
      { status: 400 }
    )
  }

  const [targetMember] = await db
    .select({ role: teamMembers.role })
    .from(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)))
    .limit(1)

  if (!targetMember) {
    return NextResponse.json({ error: "Team member not found" }, { status: 404 })
  }

  if (targetMember.role === "lead_ambassador") {
    const leadMembers = await db
      .select({ userId: teamMembers.userId })
      .from(teamMembers)
      .where(
        and(eq(teamMembers.teamId, teamId), eq(teamMembers.role, "lead_ambassador"))
      )

    if (leadMembers.length <= 1) {
      return NextResponse.json(
        { error: "A team must have at least one lead ambassador" },
        { status: 400 }
      )
    }
  }

  await db
    .delete(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)))

  const [team] = await db
    .select({ leadId: teams.leadId })
    .from(teams)
    .where(eq(teams.id, teamId))
    .limit(1)

  if (team?.leadId === userId) {
    const [newLead] = await db
      .select({ userId: teamMembers.userId })
      .from(teamMembers)
      .where(
        and(
          eq(teamMembers.teamId, teamId),
          eq(teamMembers.role, "lead_ambassador")
        )
      )
      .limit(1)

    await db
      .update(teams)
      .set({ leadId: newLead?.userId || null })
      .where(eq(teams.id, teamId))
  }

  return NextResponse.json({ ok: true })
}
