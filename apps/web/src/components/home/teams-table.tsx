"use client"

import * as React from "react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

type TeamRole = "lead_ambassador" | "ambassador" | "eboard"

export type TeamTableRow = {
  id: string
  name: string
  color?: string | null
  role: TeamRole
}

type TeamsTableProps = {
  title: string
  description: string
  teams: TeamTableRow[]
  emptyMessage?: string
}

function formatRole(role: TeamRole) {
  if (role === "lead_ambassador") return "Lead Ambassador"
  if (role === "ambassador") return "Ambassador"
  return "Eboard"
}

function roleVariant(role: TeamRole): "default" | "secondary" | "outline" {
  if (role === "lead_ambassador") return "default"
  if (role === "ambassador") return "secondary"
  return "outline"
}

export function TeamsTable({
  title,
  description,
  teams,
  emptyMessage = "No teams found.",
}: TeamsTableProps) {
  const [query, setQuery] = React.useState("")

  const filteredTeams = React.useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return teams

    return teams.filter((team) => {
      const roleLabel = formatRole(team.role).toLowerCase()
      return (
        team.name.toLowerCase().includes(normalized) ||
        roleLabel.includes(normalized)
      )
    })
  }, [query, teams])

  const rowEmptyMessage = query.trim()
    ? "No matching teams found."
    : emptyMessage

  return (
    <Card className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-3">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by team name or role"
            className="rounded-md"
          />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Team</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Members</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTeams.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-muted-foreground py-6 text-center">
                  {rowEmptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              filteredTeams.map((team) => (
                <TableRow key={team.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block size-2 rounded-full"
                        style={{
                          backgroundColor: team.color || "hsl(var(--muted-foreground))",
                        }}
                      />
                      <span>{team.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={roleVariant(team.role)}>{formatRole(team.role)}</Badge>
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/teams/${team.id}/members`}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      View Members
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
