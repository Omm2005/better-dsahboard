import { auth } from "@better-dashboard/auth"
import { db } from "@better-dashboard/db"
import { user } from "@better-dashboard/db/schema/auth"
import { teamMembers } from "@better-dashboard/db/schema/teams"
import { and, asc, eq, or } from "drizzle-orm"
import { headers } from "next/headers"
import { NextResponse } from "next/server"

type RouteContext = {
  params: Promise<{
    id: string
  }>
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id: teamId } = await context.params
  const isEboard = session.user.role === "eboard"

  const [currentMembership] = await db
    .select({
      role: teamMembers.role,
    })
    .from(teamMembers)
    .where(
      and(
        eq(teamMembers.teamId, teamId),
        eq(teamMembers.userId, session.user.id)
      )
    )
    .limit(1)

  const canManage = isEboard || currentMembership?.role === "lead_ambassador"
  if (!canManage) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const existingTeamMembers = await db
    .select({
      userId: teamMembers.userId,
    })
    .from(teamMembers)
    .where(eq(teamMembers.teamId, teamId))

  const existingMemberIds = new Set(existingTeamMembers.map((entry) => entry.userId))

  const allUsers = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.image,
    })
    .from(user)
    .where(
      or(
        eq(user.role, "member"),
        eq(user.role, "eboard"),
        eq(user.id, session.user.id)
      )
    )
    .orderBy(asc(user.name))

  const users = allUsers.filter((entry) => !existingMemberIds.has(entry.id))

  return NextResponse.json({ users })
}
