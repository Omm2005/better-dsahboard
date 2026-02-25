import { auth } from "@better-dashboard/auth"
import { db } from "@better-dashboard/db"
import { invite } from "@better-dashboard/db/schema/auth"
import { eq } from "drizzle-orm"
import { headers } from "next/headers"
import { NextResponse } from "next/server"

type RouteContext = {
  params: Promise<{
    id: string
  }>
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (session.user.role !== "eboard") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await context.params
  const [deleted] = await db
    .delete(invite)
    .where(eq(invite.id, id))
    .returning({ id: invite.id })

  if (!deleted) {
    return NextResponse.json({ error: "Invite not found" }, { status: 404 })
  }

  return NextResponse.json({ ok: true })
}
