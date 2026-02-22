import { auth } from "@better-dashboard/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import HomeShell from "@/components/home/home-shell";

export default async function Home() {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
  
    if (!session?.user) {
      redirect("/login");
    }
  return (
    <HomeShell user={{
      name: session.user.name,
      email: session.user.email,
      avatar: session.user.image || `https://ui-avatars.com/api/?name=${session.user.name}`,
    }}>
      <div className="container mx-auto max-w-3xl px-4 py-4">
        <h1 className="mb-4 text-2xl font-bold">Welcome to Better Dashboard</h1>
        <div className="grid gap-6">
          <section className="rounded-lg border p-4">
            <h2 className="mb-2 font-medium">{session.user.role}</h2>
          </section>
        </div>
      </div>
    </HomeShell>
  );
}
