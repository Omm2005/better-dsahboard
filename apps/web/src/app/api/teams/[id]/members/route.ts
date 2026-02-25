import { auth } from "@better-dashboard/auth"
import { db } from "@better-dashboard/db"
import { user } from "@better-dashboard/db/schema/auth"
import { teamMembers, teams } from "@better-dashboard/db/schema/teams"
import { and, eq, or } from "drizzle-orm"
import { headers } from "next/headers"
import { NextResponse } from "next/server"

type RouteContext = {
  params: Promise<{
    id: string
  }>
}

type CreateTeamMemberBody = {
  userId?: string
  role?: "lead_ambassador" | "ambassador"
}

export async function POST(request: Request, context: RouteContext) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id: teamId } = await context.params
  const isEboard = session.user.role === "eboard"

  const [team] = await db
    .select({ id: teams.id })
    .from(teams)
    .where(eq(teams.id, teamId))
    .limit(1)

  if (!team) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 })
  }

  const [currentMembership] = await db
    .select({ role: teamMembers.role })
    .from(teamMembers)
    .where(
      and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, session.user.id))
    )
    .limit(1)

  const canManage = isEboard || currentMembership?.role === "lead_ambassador"
  if (!canManage) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  let body: CreateTeamMemberBody
  try {
    body = (await request.json()) as CreateTeamMemberBody
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }

  const userId = body.userId?.trim()
  const role = body.role
  if (!userId) {
    return NextResponse.json({ error: "User is required" }, { status: 400 })
  }
  if (role !== "lead_ambassador" && role !== "ambassador") {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 })
  }

  const [existingMember] = await db
    .select({ id: teamMembers.id })
    .from(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)))
    .limit(1)

  if (existingMember) {
    return NextResponse.json({ error: "User is already in this team" }, { status: 400 })
  }

  const [memberUser] = await db
    .select({
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
    })
    .from(user)
    .where(and(eq(user.id, userId), or(eq(user.role, "member"), eq(user.role, "eboard"))))
    .limit(1)

  if (!memberUser) {
    return NextResponse.json({ error: "Invalid member user" }, { status: 400 })
  }

  await db.insert(teamMembers).values({
    teamId,
    userId,
    role,
  })

  if (role === "lead_ambassador") {
    await db.update(teams).set({ leadId: userId }).where(eq(teams.id, teamId))
  }

  return NextResponse.json(
    {
      member: {
        id: memberUser.id,
        name: memberUser.name,
        email: memberUser.email,
        role,
      },
    },
    { status: 201 }
  )
}
