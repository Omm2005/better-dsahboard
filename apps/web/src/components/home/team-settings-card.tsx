"use client"

import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type TeamSettingsCardProps = {
  teamId: string
  teamName: string
}

export function TeamSettingsCard({ teamId, teamName }: TeamSettingsCardProps) {
  const router = useRouter()
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)
  const [isUndoing, setIsUndoing] = React.useState(false)

  const handleUndoDelete = async (snapshot: {
    name: string
    color: string | null
    description: string | null
    members: Array<{
      userId: string
      role: "lead_ambassador" | "ambassador"
    }>
  }) => {
    if (isUndoing) return
    setIsUndoing(true)

    const restorePromise = fetch("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(snapshot),
    }).then(async (response) => {
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to restore team")
      }
      return payload
    })

    toast.promise(restorePromise, {
      loading: "Restoring team...",
      success: "Team restored",
      error: (error) => (error instanceof Error ? error.message : "Failed to restore team"),
    })

    try {
      const payload = await restorePromise
      window.dispatchEvent(new Event("teams:changed"))
      if (payload?.team?.id) {
        router.push(`/teams/${payload.team.id}/members`)
      } else {
        router.push("/")
      }
      router.refresh()
    } catch {
      // handled by toast.promise
    } finally {
      setIsUndoing(false)
    }
  }

  const handleDelete = async () => {
    if (isDeleting || isUndoing) return
    setIsDeleting(true)
    setConfirmOpen(false)

    try {
      let undoPayload: {
        name: string
        color: string | null
        description: string | null
        members: Array<{
          userId: string
          role: "lead_ambassador" | "ambassador"
        }>
      } | null = null

      const teamsResponse = await fetch("/api/teams", { method: "GET" })
      if (teamsResponse.ok) {
        const teamsPayload = await teamsResponse.json()
        const deletedTeam = Array.isArray(teamsPayload?.teams)
          ? teamsPayload.teams.find(
              (team: { id: string }) => team.id === teamId
            )
          : null

        if (deletedTeam) {
          undoPayload = {
            name: deletedTeam.name,
            color: deletedTeam.color || null,
            description: deletedTeam.description || null,
            members: Array.isArray(deletedTeam.members)
              ? deletedTeam.members.map(
                  (member: {
                    userId: string
                    role: "lead_ambassador" | "ambassador"
                  }) => ({
                    userId: member.userId,
                    role: member.role,
                  })
                )
              : [],
          }
        }
      }

      const deletePromise = fetch(`/api/teams/${teamId}`, {
        method: "DELETE",
      }).then(async (response) => {
        const payload = await response.json()
        if (!response.ok) {
          throw new Error(payload?.error || "Failed to delete team")
        }
        return payload
      })

      await toast.promise(deletePromise, {
        loading: "Deleting team...",
        success: "Team deleted",
        error: (error) => (error instanceof Error ? error.message : "Failed to delete team"),
      })

      window.dispatchEvent(new Event("teams:changed"))
      router.push("/")
      router.refresh()

      toast.success("Undo delete?", {
        description: "You can restore this team for 5 seconds.",
        duration: 5000,
        action: undoPayload
          ? {
              label: "Undo",
              onClick: () => {
                void handleUndoDelete(undoPayload)
              },
            }
          : undefined,
      })

      if (!undoPayload) {
        toast.info("Undo unavailable because team details could not be loaded before delete.")
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete team")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <Dialog.Root open={confirmOpen} onOpenChange={setConfirmOpen}>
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
              <Dialog.Title className="text-sm font-medium">Delete Team</Dialog.Title>
              <Dialog.Description className="text-muted-foreground text-xs">
                This will permanently delete <span className="font-medium">{teamName}</span> and
                remove all members from this team. This action cannot be undone.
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
                disabled={isDeleting || isUndoing}
                onClick={handleDelete}
              >
                Delete Team
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <Card className="rounded-3xl border border-destructive/30 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]">
        <CardHeader>
          <CardTitle>Team Settings</CardTitle>
          <CardDescription>Manage destructive actions for this team.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-3">
          <div className="text-muted-foreground text-xs">
            Deleting this team removes it from all member views.
          </div>
          <Button
            type="button"
            variant="destructive"
            className="rounded-md"
            disabled={isDeleting || isUndoing}
            onClick={() => setConfirmOpen(true)}
          >
            Delete Team
          </Button>
        </CardContent>
      </Card>
    </>
  )
}
