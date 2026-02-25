import { auth } from "@better-dashboard/auth"
import { db } from "@better-dashboard/db"
import { invite, user } from "@better-dashboard/db/schema/auth"
import { env } from "@better-dashboard/env/server"
import { teamMembers, teams } from "@better-dashboard/db/schema/teams"
import { MembersTable } from "@/components/home/members-table"
import { asc, eq, inArray } from "drizzle-orm"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

export default async function MembersPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    redirect("/login")
  }

  if (session.user.role !== "eboard") {
    const params = new URLSearchParams({
      unauthorized_page: "Members",
      unauthorized_description: "This page is restricted to eboard members.",
    })
    redirect(`/?${params.toString()}`)
  }

  const members = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      inviteId: user.inviteId,
    })
    .from(user)
    .orderBy(asc(user.name))

  const memberIds = members.map((entry) => entry.id)
  const memberIdSet = new Set(memberIds)

  const memberTeams = memberIds.length
    ? await db
        .select({
          userId: teamMembers.userId,
          teamName: teams.name,
        })
        .from(teamMembers)
        .innerJoin(teams, eq(teams.id, teamMembers.teamId))
        .where(inArray(teamMembers.userId, memberIds))
        .orderBy(asc(teams.name))
    : []

  const allTeams = await db
    .select({
      leadId: teams.leadId,
      teamName: teams.name,
    })
    .from(teams)
    .orderBy(asc(teams.name))

  const teamsByUserId = new Map<string, string[]>()
  for (const row of memberTeams) {
    const current = teamsByUserId.get(row.userId) || []
    current.push(row.teamName)
    teamsByUserId.set(row.userId, current)
  }

  const leadTeamsByUserId = new Map<string, string[]>()
  for (const row of allTeams) {
    if (!row.leadId || !memberIdSet.has(row.leadId)) continue
    const current = leadTeamsByUserId.get(row.leadId) || []
    current.push(row.teamName)
    leadTeamsByUserId.set(row.leadId, current)
  }

  const eboardEmails = new Set(
    (env.EBOARD_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  )

  const memberRows = members
    .filter((entry) => Boolean(entry.inviteId))
    .map((entry) => ({
      ...entry,
      signedIn: Boolean(entry.inviteId) || eboardEmails.has(entry.email.toLowerCase()),
      leadTeams: leadTeamsByUserId.get(entry.id) || [],
      teams: teamsByUserId.get(entry.id) || [],
      source: "member" as const,
    }))

  const invites = await db
    .select({
      id: invite.id,
      email: invite.email,
      userId: invite.userId,
      invitedBy: invite.invitedBy,
      userName: user.name,
    })
    .from(invite)
    .leftJoin(user, eq(user.id, invite.userId))
    .orderBy(asc(invite.email))

  const inviterIds = Array.from(
    new Set(invites.map((entry) => entry.invitedBy).filter(Boolean) as string[])
  )
  const inviters = inviterIds.length
    ? await db
        .select({
          id: user.id,
          email: user.email,
        })
        .from(user)
        .where(inArray(user.id, inviterIds))
    : []
  const inviterEmailById = new Map(inviters.map((entry) => [entry.id, entry.email]))

  const memberEmailSet = new Set(memberRows.map((entry) => entry.email.toLowerCase()))
  const inviteOnlyRows = invites
    .filter((entry) => !memberEmailSet.has(entry.email.toLowerCase()))
    .map((entry) => ({
      id: `invite-${entry.id}`,
      name: entry.userName ? `${entry.userName} (Invite)` : "Invited User",
      email: entry.email,
      role: "member" as const,
      signedIn: false,
      note: eboardEmails.has(entry.email.toLowerCase())
        ? "Env User"
        : entry.invitedBy && inviterEmailById.get(entry.invitedBy)
          ? `Invited by ${inviterEmailById.get(entry.invitedBy)}`
          : "Invited",
      leadTeams: [] as string[],
      teams: [] as string[],
      source: "invite" as const,
      inviteId: entry.id,
    }))

  const allRows = [...memberRows, ...inviteOnlyRows].sort((a, b) =>
    a.name.localeCompare(b.name)
  )

  return (
    <div className="space-y-4 p-4 md:p-6">
      <MembersTable
        title="Members"
        description="All organization members."
        members={allRows}
        currentUserId={session.user.id}
        currentUserEmail={session.user.email}
        showTeamColumns
      />
    </div>
  )
}
