"use client"

import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

type ProfileDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: {
    name: string
    email: string
    avatar: string
  }
}

export function ProfileDialog({ open, onOpenChange, user }: ProfileDialogProps) {
  const router = useRouter()
  const [name, setName] = React.useState(user.name)
  const [isSaving, setIsSaving] = React.useState(false)

  React.useEffect(() => {
    if (!open) return
    setName(user.name || "")
  }, [open, user.name])

  const initials = React.useMemo(() => {
    const parts = name.trim().split(/\s+/).filter(Boolean)
    if (!parts.length) return "U"
    return parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("")
  }, [name])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return

    const trimmedName = name.trim()
    if (!trimmedName) {
      toast.error("Name is required")
      return
    }

    const updatePromise = authClient
      .updateUser({
        name: trimmedName,
      })
      .then((result) => {
        if (result?.error) {
          throw result.error
        }
        return result
      })

    setIsSaving(true)

    toast.promise(updatePromise, {
      loading: "Saving profile...",
      success: "Profile updated",
      error: (error) => error?.message || "Update failed",
    })

    try {
      await updatePromise
      router.refresh()
      onOpenChange(false)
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
            "data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 bg-background fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border p-5 shadow-lg"
          )}
        >
          <div className="flex flex-col gap-1">
            <Dialog.Title className="text-sm font-medium">Profile</Dialog.Title>
            <Dialog.Description className="text-muted-foreground text-xs">
              Update your details.
            </Dialog.Description>
          </div>
          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Avatar className="h-14 w-14 rounded-full">
                <AvatarImage src={user.avatar} alt={name || user.name} />
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <p className="text-sm font-medium leading-none">Profile Photo</p>
                <p className="text-muted-foreground text-xs">Image is managed from your account</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="profile-name">Name</Label>
              <Input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                className="rounded-lg"
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="profile-email">Email</Label>
              <Input
                id="profile-email"
                value={user.email}
                disabled
                className="rounded-lg"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <Dialog.Close render={<Button variant="ghost" type="button" className="rounded-xl" />}>Cancel</Dialog.Close>
              <Button type="submit" disabled={isSaving} className="rounded-xl">
                {isSaving ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
