"use client"

import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"
import { toast } from "sonner"
import { SearchIcon, UsersIcon } from "@/components/ui/icons"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

type CreateTeamDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onTeamCreated?: () => void | Promise<void>
}

type UserOption = {
  id: string
  name: string
  email: string
  avatar?: string | null
}

type MemberDraft = {
  userId: string
  role: "lead_ambassador" | "ambassador"
}

export function CreateTeamDialog({ open, onOpenChange, onTeamCreated }: CreateTeamDialogProps) {
  const defaultTeamColor = "#3b82f6"
  const [name, setName] = React.useState("")
  const [color, setColor] = React.useState(defaultTeamColor)
  const [description, setDescription] = React.useState("")
  const [search, setSearch] = React.useState("")
  const [users, setUsers] = React.useState<UserOption[]>([])
  const [members, setMembers] = React.useState<MemberDraft[]>([])
  const [isLoadingUsers, setIsLoadingUsers] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)

  React.useEffect(() => {
    if (!open) return

    const loadUsers = async () => {
      setIsLoadingUsers(true)
      try {
        const response = await fetch("/api/teams/users", { method: "GET" })
        const payload = await response.json()
        if (!response.ok) {
          throw new Error(payload?.error || "Failed to load users")
        }
        setUsers(payload.users || [])
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load users")
      } finally {
        setIsLoadingUsers(false)
      }
    }

    loadUsers()
  }, [open])

  React.useEffect(() => {
    if (!open) return
    setName("")
    setColor(defaultTeamColor)
    setDescription("")
    setSearch("")
    setMembers([])
  }, [open])

  const toggleMember = (userId: string, checked: boolean) => {
    setMembers((current) => {
      if (checked) {
        if (current.some((member) => member.userId === userId)) return current
        const hasLead = current.some((member) => member.role === "lead_ambassador")
        return [
          ...current,
          { userId, role: hasLead ? "ambassador" : "lead_ambassador" },
        ]
      }
      const next = current.filter((member) => member.userId !== userId)
      const hasLead = next.some((member) => member.role === "lead_ambassador")
      if (next.length > 0 && !hasLead) {
        return [{ ...next[0], role: "lead_ambassador" }, ...next.slice(1)]
      }
      return next
    })
  }

  const updateMemberRole = (
    userId: string,
    role: "lead_ambassador" | "ambassador"
  ) => {
    setMembers((current) =>
      current.map((member) =>
        member.userId === userId ? { ...member, role } : member
      )
    )
  }

  const leadCount = React.useMemo(
    () => members.filter((member) => member.role === "lead_ambassador").length,
    [members]
  )

  const getMemberRole = (userId: string) =>
    members.find((member) => member.userId === userId)?.role || "ambassador"

  const isOnlyLead = (userId: string) =>
    getMemberRole(userId) === "lead_ambassador" && leadCount === 1

  const getInitials = (value: string) =>
    value
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U"

  const filteredUsers = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return users

    return users.filter((option) => {
      const nameMatch = option.name?.toLowerCase().includes(query)
      const emailMatch = option.email.toLowerCase().includes(query)
      return Boolean(nameMatch || emailMatch)
    })
  }, [search, users])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return

    if (!name.trim()) {
      toast.error("Team name is required")
      return
    }

    if (members.length === 0) {
      toast.error("Select at least one member")
      return
    }

    if (leadCount < 1) {
      toast.error("At least one lead ambassador is required")
      return
    }

    setIsSaving(true)
    try {
      const response = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          color,
          description: description.trim() || null,
          members,
        }),
      })
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to create team")
      }

      toast.success("Team created")
      await onTeamCreated?.()
      onOpenChange(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create team")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn(
            "data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 fixed inset-0 z-50 bg-black/20 backdrop-blur-sm"
          )}
        />
        <Dialog.Popup
          className={cn(
            "data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 bg-background fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 rounded-2xl border p-5 shadow-lg"
          )}
        >
          <div className="flex flex-col gap-1">
            <Dialog.Title className="text-sm font-medium">Create Team</Dialog.Title>
            <Dialog.Description className="text-muted-foreground text-xs">
              Create a team and assign users with roles.
            </Dialog.Description>
          </div>
          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="team-name">Team Name</Label>
              <Input
                id="team-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Growth Team"
                className="rounded-lg"
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="team-color">Team Color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="team-color"
                  type="color"
                  value={color}
                  onChange={(event) => setColor(event.target.value)}
                  className="border-input h-10 w-12 cursor-pointer rounded-md border bg-transparent p-1"
                />
                <Input
                  value={color}
                  onChange={(event) => setColor(event.target.value)}
                  placeholder="#3b82f6"
                  className="rounded-lg font-mono"
                  maxLength={7}
                />
                <div
                  className="h-10 w-10 rounded-md border"
                  style={{ backgroundColor: color }}
                  aria-label="Team color preview"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="team-description">Description</Label>
              <Input
                id="team-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Optional description"
                className="rounded-lg"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>Members</Label>
              <div className="relative">
                <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search members by name or email"
                  className="rounded-lg pl-8"
                />
              </div>
              <div className="bg-muted/30 flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                <span className="text-muted-foreground">{members.length} selected</span>
                <span className="text-muted-foreground">{leadCount} lead ambassador</span>
              </div>
              <div className="bg-muted/20 max-h-72 space-y-2 overflow-y-auto rounded-xl border p-2">
                {isLoadingUsers ? (
                  Array.from({ length: 6 }).map((_, index) => (
                    <div
                      key={`skeleton-member-${index}`}
                      className="flex flex-col gap-2 rounded-lg border bg-background/70 p-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Skeleton className="size-4 rounded-sm" />
                        <Skeleton className="size-8 rounded-full" />
                        <div className="min-w-0 space-y-1.5">
                          <Skeleton className="h-3 w-28 rounded" />
                          <Skeleton className="h-2.5 w-32 rounded sm:w-36" />
                        </div>
                      </div>
                      <div className="w-full sm:w-auto">
                        <Skeleton className="h-8 w-full rounded-md sm:hidden" />
                        <div className="hidden gap-1 sm:flex">
                          <Skeleton className="h-7 w-20 rounded-md" />
                          <Skeleton className="h-7 w-14 rounded-md" />
                        </div>
                      </div>
                    </div>
                  ))
                ) : filteredUsers.length === 0 ? (
                  <div className="text-muted-foreground flex flex-col items-center justify-center gap-2 px-3 py-8 text-xs">
                    <UsersIcon className="size-4" />
                    <p>No members found</p>
                  </div>
                ) : (
                  filteredUsers.map((option) => {
                    const isSelected = members.some(
                      (member) => member.userId === option.id
                    )
                    const role = getMemberRole(option.id)
                    return (
                      <div
                        key={option.id}
                        className={cn(
                          "flex flex-col gap-2 rounded-lg border p-2 transition-colors sm:flex-row sm:items-center sm:justify-between",
                          isSelected
                            ? "border-foreground/20 bg-background shadow-sm"
                            : "border-border bg-background/60 hover:bg-background/80"
                        )}
                      >
                        <label className="flex min-w-0 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(event) =>
                              toggleMember(option.id, event.target.checked)
                            }
                            className="accent-foreground size-4 rounded-sm"
                          />
                          <Avatar className="size-8">
                            <AvatarImage
                              src={option.avatar || undefined}
                              alt={option.name || option.email}
                            />
                            <AvatarFallback className="text-[10px] font-semibold">
                              {getInitials(option.name || option.email)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="min-w-0 text-xs">
                            <span className="block truncate font-medium">
                              {option.name || "Unnamed"}
                            </span>
                            <span className="text-muted-foreground block truncate">
                              {option.email}
                            </span>
                          </span>
                        </label>
                        <div className="w-full sm:hidden">
                          <select
                            value={role}
                            disabled={!isSelected}
                            onChange={(event) =>
                              updateMemberRole(
                                option.id,
                                event.target.value as "lead_ambassador" | "ambassador"
                              )
                            }
                            className="bg-background border-input h-8 w-full rounded-md border px-2 text-xs disabled:opacity-50"
                          >
                            <option
                              value="ambassador"
                              disabled={isOnlyLead(option.id)}
                            >
                              Ambassador
                            </option>
                            <option value="lead_ambassador">Lead</option>
                          </select>
                        </div>
                        <div className="hidden items-center gap-1 sm:flex">
                          <Button
                            type="button"
                            size="sm"
                            variant={
                              role === "ambassador"
                                ? "default"
                                : "outline"
                            }
                            className="h-7 rounded-md px-2 text-xs"
                            disabled={!isSelected || isOnlyLead(option.id)}
                            onClick={() => updateMemberRole(option.id, "ambassador")}
                          >
                            Ambassador
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={
                              role === "lead_ambassador"
                                ? "default"
                                : "outline"
                            }
                            className="h-7 rounded-md px-2 text-xs"
                            disabled={!isSelected}
                            onClick={() =>
                              updateMemberRole(option.id, "lead_ambassador")
                            }
                          >
                            Lead
                          </Button>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
              <p className="text-muted-foreground px-1 text-xs">
                At least one selected member must be a lead ambassador.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Dialog.Close
                render={<Button variant="ghost" type="button" className="rounded-xl" />}
              >
                Cancel
              </Dialog.Close>
              <Button
                type="submit"
                disabled={isSaving || members.length === 0 || leadCount < 1}
                className="rounded-xl"
              >
                {isSaving ? "Creating..." : "Create Team"}
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
