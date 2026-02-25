"use client"

import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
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
import { cn } from "@/lib/utils"

export type InviteRow = {
  id: string
  email: string
  userId: string | null
  acceptedAt: string | Date | null
  createdAt: string | Date
  userName?: string | null
}

type MembersInvitesCardProps = {
  invites: InviteRow[]
}

export function MembersInvitesCard({ invites: initialInvites }: MembersInvitesCardProps) {
  const router = useRouter()
  const [invites, setInvites] = React.useState<InviteRow[]>(initialInvites)
  const [addDialogOpen, setAddDialogOpen] = React.useState(false)
  const [email, setEmail] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const sortedInvites = React.useMemo(
    () => [...invites].sort((a, b) => a.email.localeCompare(b.email)),
    [invites]
  )

  const handleAddInvite = async () => {
    if (isSubmitting) return
    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail) return

    setIsSubmitting(true)
    const createPromise = fetch("/api/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: trimmedEmail }),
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
      setInvites((current) => [...current, payload.invite])
      setEmail("")
      setAddDialogOpen(false)
      router.refresh()
    } catch {
      // handled by toast.promise
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRemoveInvite = async (inviteId: string) => {
    if (isSubmitting) return
    setIsSubmitting(true)

    const deletePromise = fetch(`/api/invites/${inviteId}`, {
      method: "DELETE",
    }).then(async (response) => {
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to remove invite")
      }
      return payload
    })

    toast.promise(deletePromise, {
      loading: "Removing invite...",
      success: "Invite removed",
      error: (error) => (error instanceof Error ? error.message : "Failed to remove invite"),
    })

    try {
      await deletePromise
      setInvites((current) => current.filter((entry) => entry.id !== inviteId))
      router.refresh()
    } catch {
      // handled by toast.promise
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
                Add an email to allow sign up access.
              </Dialog.Description>
            </div>
            <div className="mt-4">
              <Input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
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
                disabled={isSubmitting || !email.trim()}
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
              <CardTitle>Invites</CardTitle>
              <CardDescription>
                Manage allowed member emails. If a user already exists, invite is linked automatically.
              </CardDescription>
            </div>
            <Button type="button" className="rounded-md" onClick={() => setAddDialogOpen(true)}>
              Add Users
            </Button>
          </div>
        </CardHeader>
        <CardContent>
        {sortedInvites.length === 0 ? (
          <div className="text-muted-foreground py-6 text-center text-xs">
            No invites yet.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Linked User</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Signed In</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedInvites.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>{entry.email}</TableCell>
                  <TableCell>{entry.userName || "-"}</TableCell>
                  <TableCell>{entry.acceptedAt ? "Linked" : "Pending"}</TableCell>
                  <TableCell>False</TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="rounded-md"
                      disabled={isSubmitting}
                      onClick={() => handleRemoveInvite(entry.id)}
                    >
                      Remove
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        </CardContent>
      </Card>
    </>
  )
}
