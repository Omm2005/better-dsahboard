"use client"

import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"
import { Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

type MemberRole = "lead_ambassador" | "ambassador" | "member" | "eboard"

export type MemberTableRow = {
  id: string
  name: string
  email: string
  role: MemberRole
  signedIn?: boolean
  note?: string
  leadTeams?: string[]
  teams?: string[]
  source?: "member" | "invite"
  inviteId?: string | null
}

type MembersTableProps = {
  title: string
  description: string
  members: MemberTableRow[]
  currentUserId: string
  currentUserEmail: string
  emptyMessage?: string
  showTeamColumns?: boolean
}

function formatRole(role: MemberRole) {
  if (role === "lead_ambassador") return "Lead Ambassador"
  if (role === "ambassador") return "Ambassador"
  if (role === "eboard") return "Eboard"
  return "Member"
}

function roleVariant(role: MemberRole): "default" | "secondary" | "outline" {
  if (role === "lead_ambassador") return "default"
  if (role === "ambassador") return "secondary"
  return "outline"
}

export function MembersTable({
  title,
  description,
  members,
  currentUserId,
  currentUserEmail,
  emptyMessage = "No members found.",
  showTeamColumns = false,
}: MembersTableProps) {
  const router = useRouter()
  const [query, setQuery] = React.useState("")
  const [rows, setRows] = React.useState(members)
  const [addDialogOpen, setAddDialogOpen] = React.useState(false)
  const [removeDialogUser, setRemoveDialogUser] = React.useState<MemberTableRow | null>(null)
  const [inviteEmail, setInviteEmail] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  React.useEffect(() => {
    setRows(members)
  }, [members])

  const filteredMembers = React.useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return rows

    return rows.filter((member) => {
      const roleLabel = formatRole(member.role).toLowerCase()
      return (
        member.name.toLowerCase().includes(normalized) ||
        member.email.toLowerCase().includes(normalized) ||
        roleLabel.includes(normalized) ||
        (member.note || "").toLowerCase().includes(normalized) ||
        (member.signedIn ? "true" : "false").includes(normalized)
      )
    })
  }, [query, rows])

  const rowEmptyMessage = query.trim()
    ? "No matching members found."
    : emptyMessage

  const handleAddInvite = async () => {
    if (isSubmitting) return
    const email = inviteEmail.trim().toLowerCase()
    if (!email) return

    setIsSubmitting(true)
    const createPromise = fetch("/api/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).then(async (response) => {
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to create invite")
      }
      return payload
    })

    toast.promise(createPromise, {
      loading: "Adding invite...",
      success: "Invite added",
      error: (error) => (error instanceof Error ? error.message : "Failed to create invite"),
    })

    try {
      const payload = await createPromise
      const created = payload?.invite as
        | { id: string; email: string; userId?: string | null }
        | undefined
      if (created?.id && created?.email && !created.userId) {
        setRows((current) => {
          const exists = current.some(
            (entry) => entry.email.toLowerCase() === created.email.toLowerCase()
          )
          if (exists) return current
          const next = [
            ...current,
            {
              id: `invite-${created.id}`,
              name: "Invited User",
              email: created.email,
              role: "member" as const,
              signedIn: false,
              note: `Invited by ${currentUserEmail}`,
              leadTeams: [],
              teams: [],
              source: "invite" as const,
              inviteId: created.id,
            },
          ]
          return next.sort((a, b) => a.name.localeCompare(b.name))
        })
      }
      setInviteEmail("")
      setAddDialogOpen(false)
      router.refresh()
    } catch {
      // surfaced by toast.promise
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRemoveRow = async (member: MemberTableRow) => {
    if (isSubmitting) return
    if (member.source !== "invite" && member.id === currentUserId) return

    setIsSubmitting(true)
    const removePromise =
      member.source === "invite" && member.inviteId
        ? fetch(`/api/invites/${member.inviteId}`, {
            method: "DELETE",
          }).then(async (response) => {
            const payload = await response.json()
            if (!response.ok) {
              throw new Error(payload?.error || "Failed to remove invite")
            }
            return payload
          })
        : fetch(`/api/members/${member.id}`, {
            method: "DELETE",
          }).then(async (response) => {
            const payload = await response.json()
            if (!response.ok) {
              throw new Error(payload?.error || "Failed to remove member")
            }
            return payload
          })

    toast.promise(removePromise, {
      loading: member.source === "invite" ? "Removing invite..." : "Removing member...",
      success: member.source === "invite" ? "Invite removed" : "Member removed",
      error: (error) =>
        error instanceof Error
          ? error.message
          : member.source === "invite"
            ? "Failed to remove invite"
            : "Failed to remove member",
    })

    try {
      await removePromise
      setRows((current) => {
        return current.filter((entry) => entry.id !== member.id)
      })
      router.refresh()
    } catch {
      // surfaced by toast.promise
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRoleChange = async (member: MemberTableRow, nextRole: "member" | "eboard") => {
    if (isSubmitting) return
    if (member.source === "invite") return
    if (member.id === currentUserId) return
    if (member.role === nextRole) return

    setIsSubmitting(true)
    const updatePromise = fetch(`/api/members/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    }).then(async (response) => {
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to update role")
      }
      return payload
    })

    toast.promise(updatePromise, {
      loading: "Updating role...",
      success: "Role updated",
      error: (error) => (error instanceof Error ? error.message : "Failed to update role"),
    })

    try {
      await updatePromise
      setRows((current) =>
        current.map((entry) =>
          entry.id === member.id
            ? {
                ...entry,
                role: nextRole,
              }
            : entry
        )
      )
      router.refresh()
    } catch {
      // surfaced by toast.promise
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <Dialog.Root open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop
            className={cn(
              "data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 fixed inset-0 z-50 bg-black/20 backdrop-blur-sm"
            )}
          />
          <Dialog.Popup
            className={cn(
              "data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 bg-background fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border p-5 shadow-lg"
            )}
          >
            <div className="flex flex-col gap-1">
              <Dialog.Title className="text-sm font-medium">Add Users</Dialog.Title>
              <Dialog.Description className="text-muted-foreground text-xs">
                Add an email to invite and allow sign up access.
              </Dialog.Description>
            </div>
            <div className="mt-4">
              <Input
                id="members-invite-email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="name@example.com"
                className="rounded-md"
                disabled={isSubmitting}
              />
            </div>
            <div className="mt-4 flex items-center justify-end gap-2">
              <Dialog.Close render={<Button type="button" variant="ghost" className="rounded-md" />}>
                Cancel
              </Dialog.Close>
              <Button
                type="button"
                className="rounded-md"
                disabled={isSubmitting || !inviteEmail.trim()}
                onClick={handleAddInvite}
              >
                Add Users
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <Card className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
            <Button type="button" className="rounded-md" onClick={() => setAddDialogOpen(true)}>
              Add Users
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-3">
            <Input
              id="members-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, email, role, or signed in"
              className="rounded-md"
            />
          </div>
          {filteredMembers.length === 0 ? (
            <div className="text-muted-foreground py-6 text-center text-xs">
              {rowEmptyMessage}
            </div>
          ) : (
            <>
            <div className="space-y-2 md:hidden">
              {filteredMembers.map((member) => (
                <div key={member.id} className="rounded-md border p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium">{member.name}</div>
                    {member.source === "invite" || member.id !== currentUserId ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-md"
                        disabled={isSubmitting}
                        onClick={() => setRemoveDialogUser(member)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    ) : null}
                  </div>
                  <div className="text-muted-foreground mt-1 break-all text-xs">{member.email}</div>
                  <div className="mt-3">
                    <Badge variant={roleVariant(member.role)}>{formatRole(member.role)}</Badge>
                  </div>
                  <div className="mt-3">
                    <div className="text-muted-foreground mb-1 text-[11px]">Signed In</div>
                    <Badge variant={member.signedIn === false ? "outline" : "secondary"}>
                      {member.signedIn === false ? "False" : "True"}
                    </Badge>
                  </div>
                  {member.source === "invite" ? (
                    <div className="mt-3">
                      <div className="text-muted-foreground mb-1 text-[11px]">Note</div>
                      <span className="text-xs">{member.note || "-"}</span>
                    </div>
                  ) : null}
                  {showTeamColumns ? (
                    <>
                      <div className="mt-3">
                        <div className="text-muted-foreground mb-1 text-[11px]">Lead Teams</div>
                        {member.leadTeams?.length ? (
                          <div className="flex flex-wrap gap-1">
                            {member.leadTeams.map((teamName) => (
                              <Badge key={`${member.id}-lead-mobile-${teamName}`} variant="outline">
                                {teamName}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </div>
                      <div className="mt-3">
                        <div className="text-muted-foreground mb-1 text-[11px]">Teams</div>
                        {member.teams?.length ? (
                          <div className="flex flex-wrap gap-1">
                            {member.teams.map((teamName) => (
                              <Badge key={`${member.id}-teams-mobile-${teamName}`} variant="secondary">
                                {teamName}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </div>
                    </>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Signed In</TableHead>
                    <TableHead>Note</TableHead>
                    {showTeamColumns ? <TableHead>Lead Teams</TableHead> : null}
                    {showTeamColumns ? <TableHead>Teams</TableHead> : null}
                    <TableHead className="w-12 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMembers.map((member) => (
                    <TableRow key={member.id} className="rounded-lg">
                      <TableCell className="font-medium">{member.name}</TableCell>
                      <TableCell>{member.email}</TableCell>
                      <TableCell>
                        {member.source !== "invite" && member.id !== currentUserId ? (
                          <Select
                            value={member.role}
                            onValueChange={(value) =>
                              handleRoleChange(member, value as "member" | "eboard")
                            }
                          >
                            <SelectTrigger
                              id={`members-role-desktop-${member.id}`}
                              className="h-8 w-[130px] rounded-md"
                              disabled={isSubmitting}
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent align="start">
                              <SelectItem value="member">Member</SelectItem>
                              <SelectItem value="eboard">Eboard</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge variant={roleVariant(member.role)}>{formatRole(member.role)}</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={member.signedIn === false ? "outline" : "secondary"}>
                          {member.signedIn === false ? "False" : "True"}
                        </Badge>
                      </TableCell>
                      <TableCell>{member.source === "invite" ? member.note || "-" : "-"}</TableCell>
                      {showTeamColumns ? (
                        <TableCell>
                          {member.leadTeams?.length ? (
                            <div className="flex flex-wrap gap-1">
                              {member.leadTeams.map((teamName) => (
                                <Badge key={`${member.id}-lead-${teamName}`} variant="outline">
                                  {teamName}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      ) : null}
                      {showTeamColumns ? (
                        <TableCell>
                          {member.teams?.length ? (
                            <div className="flex flex-wrap gap-1">
                              {member.teams.map((teamName) => (
                                <Badge key={`${member.id}-team-${teamName}`} variant="secondary">
                                  {teamName}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      ) : null}
                      <TableCell className="text-right">
                        {member.source === "invite" || member.id !== currentUserId ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="rounded-md"
                            disabled={isSubmitting}
                            onClick={() => setRemoveDialogUser(member)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        ) : (
                          <Badge variant="outline">You</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog.Root
        open={!!removeDialogUser}
        onOpenChange={(open) => {
          if (!open) setRemoveDialogUser(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop
            className={cn(
              "data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 fixed inset-0 z-50 bg-black/20 backdrop-blur-sm"
            )}
          />
          <Dialog.Popup
            className={cn(
              "data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 bg-background fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border p-5 shadow-lg"
            )}
          >
            <div className="flex flex-col gap-1">
              <Dialog.Title className="text-sm font-medium">Confirm Remove</Dialog.Title>
              <Dialog.Description className="text-muted-foreground text-xs">
                {removeDialogUser?.source === "invite"
                  ? `Remove invite for ${removeDialogUser.email}?`
                  : `Remove ${removeDialogUser?.name}? This deletes the user and invite access.`}
              </Dialog.Description>
            </div>
            <div className="mt-4 flex items-center justify-end gap-2">
              <Dialog.Close render={<Button type="button" variant="ghost" className="rounded-md" />}>
                Cancel
              </Dialog.Close>
              <Button
                type="button"
                variant="destructive"
                className="rounded-md"
                disabled={!removeDialogUser || isSubmitting}
                onClick={() => {
                  if (!removeDialogUser) return
                  handleRemoveRow(removeDialogUser)
                  setRemoveDialogUser(null)
                }}
              >
                Remove
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  )
}
