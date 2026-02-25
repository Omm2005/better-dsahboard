"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroupAction,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { NavUser } from "../sidebar/nav-user"
import {
  ChartSplineIcon,
  ChevronRightIcon,
  PlusIcon,
  SquareActivityIcon,
  UsersIcon,
} from "@/components/ui/icons"
import { CreateTeamDialog } from "../sidebar/create-team-dialog"

type HomeShellProps = {
  children: React.ReactNode,
  user: {
    id: string
    name: string
    email: string
    role: string
    avatar: string
  }
}

export default function HomeShell({ children, user }: HomeShellProps) {
  const router = useRouter()
  const pathname = usePathname()
  const handledUnauthorizedRef = React.useRef<string | null>(null)
  const [createTeamOpen, setCreateTeamOpen] = React.useState(false)
  const [teams, setTeams] = React.useState<
    Array<{
      id: string
      name: string
      color?: string | null
    }>
  >([])
  const [isLoadingTeams, setIsLoadingTeams] = React.useState(false)
  const [hoveredTeamId, setHoveredTeamId] = React.useState<string | null>(null)
  const [openTeams, setOpenTeams] = React.useState<Record<string, boolean>>({})

  const loadTeams = React.useCallback(async () => {
    setIsLoadingTeams(true)
    try {
      const response = await fetch("/api/teams", { method: "GET" })
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to load teams")
      }
      setTeams(payload.teams || [])
    } catch {
      setTeams([])
    } finally {
      setIsLoadingTeams(false)
    }
  }, [])

  React.useEffect(() => {
    loadTeams()
  }, [loadTeams])

  React.useEffect(() => {
    const handleTeamsChanged = () => {
      loadTeams()
    }

    window.addEventListener("teams:changed", handleTeamsChanged)
    return () => {
      window.removeEventListener("teams:changed", handleTeamsChanged)
    }
  }, [loadTeams])

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const page = params.get("unauthorized_page")
    if (!page) return

    const description =
      params.get("unauthorized_description") ||
      "You do not have permission to view this page."
    const key = `${page}:${description}`
    if (handledUnauthorizedRef.current === key) return
    handledUnauthorizedRef.current = key

    const timer = window.setTimeout(() => {
      toast.info(`You are not authorized to access "${page}"`, {
        description,
      })

      const nextParams = new URLSearchParams(params.toString())
      nextParams.delete("unauthorized_page")
      nextParams.delete("unauthorized_description")
      const nextQuery = nextParams.toString()
      window.history.replaceState(
        {},
        "",
        nextQuery ? `${pathname}?${nextQuery}` : pathname
      )
    }, 50)

    return () => window.clearTimeout(timer)
  }, [pathname])

  return (
    <SidebarProvider defaultOpen>
      <Sidebar collapsible="offcanvas" variant="sidebar" className="h-screen">
        {/* Sidebar header */}
        <SidebarHeader>
          <div className="flex items-center gap-2 px-4 py-3">
            <div className="text-sm font-medium">Better Dashboard</div>
          </div>
        </SidebarHeader>
        <SidebarContent>
                      <SidebarGroup>
              <SidebarGroupLabel>Pages</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="flex flex-col gap-1">
                  <SidebarMenuItem >
                    <SidebarMenuButton
                        isActive={pathname === "/"}
                        onClick={() => router.push("/")}
                      >
                        <ChartSplineIcon />
                        <span>Overview</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  {user.role === "eboard" ? (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        isActive={pathname === "/members"}
                        onClick={() => router.push("/members")}
                      >
                        <UsersIcon />
                        <span>Members</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ) : null}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            <SidebarGroup>
              <SidebarGroupLabel>Teams</SidebarGroupLabel>
                {user.role === "eboard" ? (
                <SidebarGroupAction
                  aria-label="Create team"
                  title="Create team"
                  onClick={() => setCreateTeamOpen(true)}
                  className="rounded-md"
                >
                  <PlusIcon />
                </SidebarGroupAction>
                ) : null}
              <SidebarGroupContent>
                <SidebarMenu>
                  {isLoadingTeams ? (
                    <>
                      <SidebarMenuSkeleton showIcon />
                      <SidebarMenuSkeleton showIcon />
                      <SidebarMenuSkeleton showIcon />
                    </>
                  ) : teams.length === 0 ? (
                    <SidebarMenuItem>
                      <SidebarMenuButton>
                        <SquareActivityIcon />
                        <span>No teams yet</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ) : (
                    teams.map((team) => (
                      <SidebarMenuItem key={team.id}>
                        <SidebarMenuButton
                          aria-expanded={!!openTeams[team.id]}
                          onClick={() =>
                            setOpenTeams((current) => ({
                              ...current,
                              [team.id]: !current[team.id],
                            }))
                          }
                          onMouseEnter={() => setHoveredTeamId(team.id)}
                          onMouseLeave={() => setHoveredTeamId((current) => (current === team.id ? null : current))}
                          style={
                            (hoveredTeamId === team.id && team.color) || pathname.includes(`teams/${team.id}`)
                              ? {
                                  backgroundImage: `linear-gradient(165deg, transparent 40%, ${team.color}60 100%)`,
                                }
                              : undefined
                          }
                          className="transition-[background-image] duration-200"
                        >
                          <span>{team.name}</span>
                          <ChevronRightIcon
                            className={`ml-auto transition-transform duration-200 ${openTeams[team.id] ? "rotate-90" : ""}`}
                          />
                        </SidebarMenuButton>
                        {openTeams[team.id] ? (
                          <SidebarMenuSub className="py-1" >
                            <SidebarMenuSubItem>
                              <SidebarMenuSubButton
                                href={`/teams/${team.id}/members`}
                                className="rounded-md"
                                isActive={pathname === `/teams/${team.id}/members`}
                                onClick={(event) => {
                                  event.preventDefault()
                                  router.push(`/teams/${team.id}/members` as never)
                                }}
                              >
                                <span>Members</span>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                            <SidebarMenuSubItem>
                              <SidebarMenuSubButton
                                href={`/teams/${team.id}/settings`}
                                className="rounded-md"
                                isActive={pathname === `/teams/${team.id}/settings`}
                                onClick={(event) => {
                                  event.preventDefault()
                                  router.push(`/teams/${team.id}/settings` as never)
                                }}
                              >
                                <span>Settings</span>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          </SidebarMenuSub>
                        ) : null}
                      </SidebarMenuItem>
                    ))
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            <CreateTeamDialog
              open={createTeamOpen}
              onOpenChange={setCreateTeamOpen}
              onTeamCreated={loadTeams}
            />
        </SidebarContent>
        <SidebarFooter>
        <NavUser user={user} />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <div className="flex items-center gap-2 px-4 py-3">
          <SidebarTrigger className={'cursor-pointer'} />
          <div className="text-sm font-medium">Home</div>
        </div>
        <div className="flex-1">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
