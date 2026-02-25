"use client"

import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"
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

type TeamMemberRole = "lead_ambassador" | "ambassador"

type TeamMemberRow = {
  id: string
  name: string
  email: string
  role: TeamMemberRole
}

type AvailableUser = {
  id: string
  name: string
  email: string
  avatar?: string | null
}

type TeamMembersTableProps = {
  title: string
  description: string
  teamId: string
  currentUserId: string
  canManage: boolean
  members: TeamMemberRow[]
  emptyMessage?: string
}

function formatRole(role: TeamMemberRole) {
  return role === "lead_ambassador" ? "Lead Ambassador" : "Ambassador"
}

function roleVariant(role: TeamMemberRole): "default" | "secondary" {
  return role === "lead_ambassador" ? "default" : "secondary"
}

export function TeamMembersTable({
  title,
  description,
  teamId,
  currentUserId,
  canManage,
  members: initialMembers,
  emptyMessage = "No members found.",
}: TeamMembersTableProps) {
  const [query, setQuery] = React.useState("")
  const [members, setMembers] = React.useState<TeamMemberRow[]>(initialMembers)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const [addDialogOpen, setAddDialogOpen] = React.useState(false)
  const [availableUsers, setAvailableUsers] = React.useState<AvailableUser[]>([])
  const [isLoadingUsers, setIsLoadingUsers] = React.useState(false)
  const [addQuery, setAddQuery] = React.useState("")
  const [addRoleByUserId, setAddRoleByUserId] = React.useState<Record<string, TeamMemberRole>>({})

  const [removeDialogUser, setRemoveDialogUser] = React.useState<TeamMemberRow | null>(null)

  const filteredMembers = React.useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return members

    return members.filter((member) => {
      return (
        member.name.toLowerCase().includes(normalized) ||
        member.email.toLowerCase().includes(normalized) ||
        formatRole(member.role).toLowerCase().includes(normalized)
      )
    })
  }, [members, query])

  const rowEmptyMessage = query.trim() ? "No matching members found." : emptyMessage

  const loadAvailableUsers = React.useCallback(async () => {
    setIsLoadingUsers(true)
    try {
      const response = await fetch(`/api/teams/${teamId}/users`, { method: "GET" })
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to load users")
      }
      setAvailableUsers(payload.users || [])
      setAddRoleByUserId((current) => {
        const next = { ...current }
        for (const entry of payload.users || []) {
          if (!next[entry.id]) {
            next[entry.id] = "ambassador"
          }
        }
        return next
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load users")
    } finally {
      setIsLoadingUsers(false)
    }
  }, [teamId])

  const filteredAvailableUsers = React.useMemo(() => {
    const normalized = addQuery.trim().toLowerCase()
    if (!normalized) return availableUsers
    return availableUsers.filter((entry) => {
      return (
        entry.name.toLowerCase().includes(normalized) ||
        entry.email.toLowerCase().includes(normalized)
      )
    })
  }, [addQuery, availableUsers])

  React.useEffect(() => {
    setMembers(initialMembers)
  }, [initialMembers])

  React.useEffect(() => {
    if (!canManage || !addDialogOpen) return
    loadAvailableUsers()
  }, [canManage, addDialogOpen, loadAvailableUsers])

  const handleAddMember = async (userId: string) => {
    if (!userId || isSubmitting) return
    const role = addRoleByUserId[userId] || "ambassador"
    setIsSubmitting(true)
    const addPromise = fetch(`/api/teams/${teamId}/members`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId,
        role,
      }),
    }).then(async (response) => {
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to add member")
      }
      return payload
    })

    toast.promise(addPromise, {
      loading: "Adding member...",
      success: "Member added to team",
      error: (error) => (error instanceof Error ? error.message : "Failed to add member"),
    })

    try {
      const payload = await addPromise
      setMembers((current) =>
        [...current, payload.member].sort((a, b) => a.name.localeCompare(b.name))
      )
      setAvailableUsers((current) => current.filter((option) => option.id !== userId))
    } catch {
      // Error is already handled and surfaced via toast.promise.
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRoleChange = async (userId: string, role: TeamMemberRole) => {
    if (isSubmitting) return
    const currentMember = members.find((member) => member.id === userId)
    if (!currentMember || currentMember.role === role) return
    setIsSubmitting(true)
    const updatePromise = fetch(`/api/teams/${teamId}/members/${userId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ role }),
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
      setMembers((current) =>
        current.map((member) => (member.id === userId ? { ...member, role } : member))
      )
    } catch {
      // Error is already handled and surfaced via toast.promise.
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRemoveMember = async (userId: string) => {
    if (isSubmitting) return
    setIsSubmitting(true)

    const removePromise = fetch(`/api/teams/${teamId}/members/${userId}`, {
      method: "DELETE",
    }).then(async (response) => {
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to remove member")
      }
      return payload
    })

    toast.promise(removePromise, {
      loading: "Removing member...",
      success: "Member removed from team",
      error: (error) => (error instanceof Error ? error.message : "Failed to remove member"),
    })

    try {
      await removePromise
      setRemoveDialogUser(null)
      setMembers((current) => current.filter((member) => member.id !== userId))
      if (addDialogOpen) {
        loadAvailableUsers()
      }
    } catch {
      // Error is already handled and surfaced via toast.promise.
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
              "data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 bg-background fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border p-5 shadow-lg"
            )}
          >
            <div className="flex flex-col gap-1">
              <Dialog.Title className="text-sm font-medium">Add Members</Dialog.Title>
              <Dialog.Description className="text-muted-foreground text-xs">
                Add a new member to this team and assign a role.
              </Dialog.Description>
            </div>
            <div className="mt-4">
              <Input
                value={addQuery}
                onChange={(event) => setAddQuery(event.target.value)}
                placeholder="Search available users"
                className="rounded-md"
                disabled={isLoadingUsers}
              />
            </div>
            <div className="mt-3 max-h-72 overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Add</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingUsers ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground py-6 text-center">
                        Loading users...
                      </TableCell>
                    </TableRow>
                  ) : filteredAvailableUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground py-6 text-center">
                        No available users found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAvailableUsers.map((option) => (
                      <TableRow key={option.id}>
                        <TableCell className="font-medium">{option.name}</TableCell>
                        <TableCell>{option.email}</TableCell>
                        <TableCell>
                          <Select
                            value={addRoleByUserId[option.id] || "ambassador"}
                            onValueChange={(value) =>
                              setAddRoleByUserId((current) => ({
                                ...current,
                                [option.id]: value as TeamMemberRole,
                              }))
                            }
                          >
                            <SelectTrigger className="h-8 w-full rounded-md" disabled={isSubmitting}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent align="start">
                              <SelectItem value="ambassador">Ambassador</SelectItem>
                              <SelectItem value="lead_ambassador">Lead Ambassador</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            className="rounded-md"
                            size="sm"
                            disabled={isSubmitting}
                            onClick={() => handleAddMember(option.id)}
                          >
                            Add
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <div className="mt-4 flex items-center justify-end gap-2">
              <Dialog.Close render={<Button type="button" variant="ghost" className="rounded-md" />}>
                Cancel
              </Dialog.Close>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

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
              <Dialog.Title className="text-sm font-medium">Remove Member</Dialog.Title>
              <Dialog.Description className="text-muted-foreground text-xs">
                {removeDialogUser
                  ? `Are you sure you want to remove ${removeDialogUser.name} from this team?`
                  : "Are you sure you want to remove this member from this team?"}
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
                  handleRemoveMember(removeDialogUser.id)
                }}
              >
                Confirm Remove
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <Card className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]">
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {canManage ? (
            <Button type="button" className="rounded-md" onClick={() => setAddDialogOpen(true)}>
              Add Members
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          <div className="mb-3">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, email, or role"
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
                {filteredMembers.map((member) => {
                  const isSelf = member.id === currentUserId
                  return (
                    <div key={member.id} className="rounded-md border p-3">
                      <div className="font-medium">{member.name}</div>
                      <div className="text-muted-foreground mb-3 text-xs break-all">{member.email}</div>
                      <div className="grid grid-cols-1 gap-2">
                        {canManage && !isSelf ? (
                          <Select
                            value={member.role}
                            onValueChange={(value) =>
                              handleRoleChange(member.id, value as TeamMemberRole)
                            }
                          >
                            <SelectTrigger className="h-8 w-full rounded-md" disabled={isSubmitting}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent align="start">
                              <SelectItem value="ambassador">Ambassador</SelectItem>
                              <SelectItem value="lead_ambassador">Lead Ambassador</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge variant={roleVariant(member.role)}>{formatRole(member.role)}</Badge>
                        )}
                        {canManage ? (
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            className="rounded-md"
                            disabled={isSubmitting || isSelf}
                            title={isSelf ? "You cannot remove yourself from the team" : undefined}
                            onClick={() => setRemoveDialogUser(member)}
                          >
                            Remove
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      {canManage ? <TableHead>Actions</TableHead> : null}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMembers.map((member) => {
                      const isSelf = member.id === currentUserId
                      return (
                        <TableRow key={member.id}>
                          <TableCell className="font-medium">{member.name}</TableCell>
                          <TableCell>{member.email}</TableCell>
                          <TableCell>
                            {canManage && !isSelf ? (
                              <Select
                                value={member.role}
                                onValueChange={(value) =>
                                  handleRoleChange(member.id, value as TeamMemberRole)
                                }
                              >
                                <SelectTrigger className="h-8 rounded-md" disabled={isSubmitting}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent align="start">
                                  <SelectItem value="ambassador">Ambassador</SelectItem>
                                  <SelectItem value="lead_ambassador">Lead Ambassador</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              <Badge variant={roleVariant(member.role)}>{formatRole(member.role)}</Badge>
                            )}
                          </TableCell>
                          {canManage ? (
                            <TableCell>
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                className="rounded-md"
                                disabled={isSubmitting || isSelf}
                                title={isSelf ? "You cannot remove yourself from the team" : undefined}
                                onClick={() => setRemoveDialogUser(member)}
                              >
                                Remove
                              </Button>
                            </TableCell>
                          ) : null}
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </>
  )
}
