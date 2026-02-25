import { auth } from "@better-dashboard/auth"
import { db } from "@better-dashboard/db"
import { user } from "@better-dashboard/db/schema/auth"
import { teamMembers, teams } from "@better-dashboard/db/schema/teams"
import { TeamMembersTable } from "@/components/home/team-members-table"
import { and, asc, eq } from "drizzle-orm"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

type TeamMembersPageProps = {
  params: Promise<{
    id: string
  }>
}

export default async function TeamMembersPage({ params }: TeamMembersPageProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    redirect("/login")
  }

  const { id } = await params

  const [team] = await db
    .select({
      id: teams.id,
      name: teams.name,
    })
    .from(teams)
    .where(eq(teams.id, id))
    .limit(1)

  if (!team) {
    redirect("/")
  }

  const isEboard = session.user.role === "eboard"
  let currentUserTeamRole: "lead_ambassador" | "ambassador" | null = null

  if (!isEboard) {
    const [currentMembership] = await db
      .select({ role: teamMembers.role })
      .from(teamMembers)
      .where(and(eq(teamMembers.teamId, id), eq(teamMembers.userId, session.user.id)))
      .limit(1)

    currentUserTeamRole = currentMembership?.role || null

    if (!currentMembership) {
      const search = new URLSearchParams({
        unauthorized_page: `${team.name} Members`,
        unauthorized_description: "You can only view members for teams you belong to.",
      })
      redirect(`/?${search.toString()}`)
    }
  }

  const teamMemberRows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: teamMembers.role,
    })
    .from(teamMembers)
    .innerJoin(user, eq(user.id, teamMembers.userId))
    .where(eq(teamMembers.teamId, id))
    .orderBy(asc(user.name))

  return (
    <div className="p-4 md:p-6">
      <TeamMembersTable
        title={`${team.name} Members`}
        description="Members assigned to this team."
        teamId={id}
        currentUserId={session.user.id}
        canManage={isEboard || currentUserTeamRole === "lead_ambassador"}
        members={teamMemberRows}
        emptyMessage="This team has no members yet."
      />
    </div>
  )
}
