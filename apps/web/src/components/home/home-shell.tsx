"use client"

import * as React from "react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { NavUser } from "../sidebar/nav-user"

type HomeShellProps = {
  children: React.ReactNode,
  user: {
    name: string
    email: string
    avatar: string
  }
}

export default function HomeShell({ children, user }: HomeShellProps) {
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
        {/* Sidebar content */}
        <div className="flex items-center gap-2 px-4 py-3">
          <div className="text-sm font-medium">Better Dashboard</div>
        </div>
        </SidebarContent>
        <SidebarFooter>
        <NavUser user={user} />
        </SidebarFooter>
      </Sidebar>
      <SidebarRail />
      <SidebarInset>
        <div className="flex items-center gap-2 px-4 py-3">
          <SidebarTrigger />
          <div className="text-sm font-medium">Home</div>
        </div>
        <div className="flex-1">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
