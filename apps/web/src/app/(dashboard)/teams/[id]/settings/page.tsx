import { auth } from "@better-dashboard/auth"
import { db } from "@better-dashboard/db"
import { teamMembers, teams } from "@better-dashboard/db/schema/teams"
import { TeamSettingsCard } from "@/components/home/team-settings-card"
import { and, eq } from "drizzle-orm"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

type TeamSettingsPageProps = {
  params: Promise<{
    id: string
  }>
}

export default async function TeamSettingsPage({ params }: TeamSettingsPageProps) {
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

  if (!isEboard) {
    const [membership] = await db
      .select({
        role: teamMembers.role,
      })
      .from(teamMembers)
      .where(
        and(eq(teamMembers.teamId, id), eq(teamMembers.userId, session.user.id))
      )
      .limit(1)

    const canManage = membership?.role === "lead_ambassador"
    if (!canManage) {
      const search = new URLSearchParams({
        unauthorized_page: `${team.name} Settings`,
        unauthorized_description: "Only eboard or team leads can manage team settings.",
      })
      redirect(`/?${search.toString()}`)
    }
  }

  return (
    <div className="p-4 md:p-6">
      <TeamSettingsCard teamId={team.id} teamName={team.name} />
    </div>
  )
}
