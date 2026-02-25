import { auth } from "@better-dashboard/auth"
import { db } from "@better-dashboard/db"
import { teamMembers, teams } from "@better-dashboard/db/schema/teams"
import { and, eq } from "drizzle-orm"
import { headers } from "next/headers"
import { NextResponse } from "next/server"

type RouteContext = {
  params: Promise<{
    id: string
  }>
}

export async function DELETE(_request: Request, context: RouteContext) {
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

  const [membership] = await db
    .select({ role: teamMembers.role })
    .from(teamMembers)
    .where(
      and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, session.user.id))
    )
    .limit(1)

  const canDelete = isEboard || membership?.role === "lead_ambassador"
  if (!canDelete) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  await db.delete(teams).where(eq(teams.id, teamId))

  return NextResponse.json({ ok: true })
}
