import { auth } from "@better-dashboard/auth";
import { db } from "@better-dashboard/db";
import { user } from "@better-dashboard/db/schema/auth";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import HomeShell from "@/components/home/home-shell";

type Props = {
    children: React.ReactNode
}

export default async function DashboardLayout({
    children
}: Props) {
        const session = await auth.api.getSession({
          headers: await headers(),
        });
      
        if (!session?.user) {
          redirect("/login");
        }
        const role = session.user.role || "member";
        let inviteId = (session.user as { inviteId?: string | null }).inviteId;
        if (!inviteId && role !== "eboard") {
          const [dbUser] = await db
            .select({ inviteId: user.inviteId })
            .from(user)
            .where(eq(user.id, session.user.id))
            .limit(1);
          inviteId = dbUser?.inviteId ?? null;
          if (!inviteId) {
            redirect("/unauthorized");
          }
        }
    return (
        <HomeShell user={{
              id: session.user.id,
              name: session.user.name,
              email: session.user.email,
              role,
              avatar: session.user.image || `https://ui-avatars.com/api/?name=${session.user.name}`,
            }}>
                {children}
        </HomeShell>
  )
}
