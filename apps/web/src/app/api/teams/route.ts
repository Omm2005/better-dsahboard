import { auth } from "@better-dashboard/auth"
import { db } from "@better-dashboard/db"
import { user } from "@better-dashboard/db/schema/auth"
import { teamMembers, teams } from "@better-dashboard/db/schema/teams"
import { and, asc, desc, eq, inArray, or } from "drizzle-orm"
import { headers } from "next/headers"
import { NextResponse } from "next/server"

type CreateTeamBody = {
  name?: string
  color?: string | null
  description?: string | null
  members?: Array<{
    userId: string
    role: "lead_ambassador" | "ambassador"
  }>
}

export async function GET() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const isEboard = session.user.role === "eboard"

  if (session.user.role !== "eboard" && session.user.role !== "member") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const allowedTeamIds = isEboard
    ? null
    : (
        await db
          .select({ teamId: teamMembers.teamId })
          .from(teamMembers)
          .where(eq(teamMembers.userId, session.user.id))
      ).map((entry) => entry.teamId)

  if (!isEboard && (!allowedTeamIds || allowedTeamIds.length === 0)) {
    return NextResponse.json({ teams: [] })
  }

  const allTeams = isEboard
    ? await db
        .select({
          id: teams.id,
          name: teams.name,
          color: teams.color,
          description: teams.description,
          createdAt: teams.createdAt,
        })
        .from(teams)
        .orderBy(desc(teams.createdAt))
    : await db
        .select({
          id: teams.id,
          name: teams.name,
          color: teams.color,
          description: teams.description,
          createdAt: teams.createdAt,
        })
        .from(teams)
        .where(inArray(teams.id, allowedTeamIds!))
        .orderBy(desc(teams.createdAt))

  if (!allTeams.length) {
    return NextResponse.json({ teams: [] })
  }

  const allTeamMembers = await db
    .select({
      teamId: teamMembers.teamId,
      userId: teamMembers.userId,
      role: teamMembers.role,
      name: user.name,
      email: user.email,
    })
    .from(teamMembers)
    .innerJoin(user, eq(user.id, teamMembers.userId))
    .where(inArray(teamMembers.teamId, allTeams.map((team) => team.id)))
    .orderBy(asc(user.name))

  const membersByTeamId = new Map<
    string,
    Array<{
      userId: string
      role: "lead_ambassador" | "ambassador"
      name: string
      email: string
    }>
  >()

  for (const member of allTeamMembers) {
    const current = membersByTeamId.get(member.teamId) || []
    current.push({
      userId: member.userId,
      role: member.role,
      name: member.name,
      email: member.email,
    })
    membersByTeamId.set(member.teamId, current)
  }

  const teamsWithMembers = allTeams.map((team) => ({
    ...team,
    members: membersByTeamId.get(team.id) || [],
  }))

  return NextResponse.json({ teams: teamsWithMembers })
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

  let body: CreateTeamBody
  try {
    body = (await request.json()) as CreateTeamBody
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }

  const teamName = body.name?.trim()
  if (!teamName) {
    return NextResponse.json({ error: "Team name is required" }, { status: 400 })
  }
  const teamColor = body.color?.trim() || null
  if (teamColor && !/^#[0-9a-fA-F]{6}$/.test(teamColor)) {
    return NextResponse.json({ error: "Invalid team color" }, { status: 400 })
  }

  const members = Array.isArray(body.members) ? body.members : []
  const normalizedMembers = members
    .filter((member): member is { userId: string; role: "lead_ambassador" | "ambassador" } =>
      !!member?.userId &&
      (member.role === "lead_ambassador" || member.role === "ambassador")
    )
    .filter(
      (member, index, arr) => arr.findIndex((item) => item.userId === member.userId) === index
    )

  if (!normalizedMembers.length) {
    return NextResponse.json(
      { error: "Select at least one team member" },
      { status: 400 }
    )
  }

  const hasLeadAmbassador = normalizedMembers.some(
    (member) => member.role === "lead_ambassador"
  )
  if (!hasLeadAmbassador) {
    return NextResponse.json(
      { error: "Assign at least one lead ambassador" },
      { status: 400 }
    )
  }

  const eligibleUsers = await db
    .select({ id: user.id })
    .from(user)
    .where(
      and(
        inArray(user.id, normalizedMembers.map((member) => member.userId)),
        or(
          eq(user.role, "member"),
          eq(user.role, "eboard"),
          eq(user.id, session.user.id)
        )
      )
    )

  const eligibleMemberIds = new Set(
    eligibleUsers.map((entry) => entry.id)
  )

  const validMembers = normalizedMembers.filter((member) =>
    eligibleMemberIds.has(member.userId)
  )

  if (validMembers.length !== normalizedMembers.length) {
    return NextResponse.json(
      { error: "Some selected users are invalid" },
      { status: 400 }
    )
  }

  const leadMember = validMembers.find(
    (member) => member.role === "lead_ambassador"
  )

  const createdTeam = await db.transaction(async (tx) => {
    const [newTeam] = await tx
      .insert(teams)
      .values({
        name: teamName,
        color: teamColor,
        description: body.description?.trim() || null,
        leadId: leadMember?.userId || null,
      })
      .returning({
        id: teams.id,
        name: teams.name,
        color: teams.color,
      })

    if (validMembers.length) {
      await tx.insert(teamMembers).values(
        validMembers.map((member) => ({
          teamId: newTeam.id,
          userId: member.userId,
          role: member.role,
        }))
      )
    }

    return newTeam
  })

  return NextResponse.json({ team: createdTeam }, { status: 201 })
}
