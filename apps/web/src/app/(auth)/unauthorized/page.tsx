"use client";

import { useRouter } from "next/navigation";
import { TriangleAlertIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";

export default function UnauthorizedPage() {
  const router = useRouter();

  const handleLogout = async () => {
    await authClient.signOut();
    router.replace("/login");
  };

  return (
    <div className="bg-background flex min-h-svh items-center justify-center px-4">
      <Card className="w-full max-w-md rounded-2xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex size-10 items-center justify-center rounded-md border border-foreground/10">
            <TriangleAlertIcon className="size-5" />
          </div>
          <CardTitle className="text-2xl font-semibold">You are not authorized</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
          <p className="text-muted-foreground text-sm">
            Your email is not approved for this dashboard. Contact an eboard member to get invited.
          </p>
          <Button
            type="button"
            className="w-full rounded-md"
            onClick={handleLogout}
          >
            Logout
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
