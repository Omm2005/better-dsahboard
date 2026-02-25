import { auth } from "@better-dashboard/auth"
import { db } from "@better-dashboard/db"
import { user } from "@better-dashboard/db/schema/auth"
import { asc, eq, or } from "drizzle-orm"
import { headers } from "next/headers"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (session.user.role !== "eboard") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const users = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.image,
    })
    .from(user)
    .where(
      or(
        eq(user.role, "member"),
        eq(user.role, "eboard"),
        eq(user.id, session.user.id)
      )
    )
    .orderBy(asc(user.name))

  return NextResponse.json({ users })
}
