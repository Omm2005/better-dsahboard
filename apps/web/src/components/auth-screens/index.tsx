"use client";

import { useState } from "react";

import SignInForm from "@/components/auth-screens/sign-in-form";
import SignUpForm from "@/components/auth-screens/sign-up-form";
import {
  ChartSpline
} from "@/components/ui/icons";

export default function AuthScreens() {
  const [showSignIn, setShowSignIn] = useState(false);

  return (
   
      <div className="flex h-full w-full max-w-sm flex-col items-center justify-center gap-6">
        <div className="flex items-start gap-2 self-center font-medium">
          <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
            <ChartSpline className="size-4" />
          </div>
            Better Dashboard
        </div >
        {showSignIn ? (
          <SignUpForm onSwitchToSignIn={() => setShowSignIn(false)} />
        ) : (
          <SignInForm onSwitchToSignUp={() => setShowSignIn(true)} />
        )}
        <div />
      </div>
  );
}
