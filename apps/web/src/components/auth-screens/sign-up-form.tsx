"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";

import Loader from "../loader";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type SignUpFormProps = {
  onSwitchToSignIn: () => void;
  className?: string;
};

export default function SignUpForm({
  onSwitchToSignIn,
  className,
  ...props
}: SignUpFormProps) {
  const router = useRouter();
  const { isPending } = authClient.useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isUnauthorizedSignupError = (error: unknown) => {
    const payload = error as
      | {
          error?: {
            message?: string;
            statusText?: string;
            code?: string;
          };
        }
      | undefined;

    const values = [
      payload?.error?.message,
      payload?.error?.statusText,
      payload?.error?.code,
    ]
      .filter(Boolean)
      .map((value) => String(value).toLowerCase());

    return values.some((value) => value.includes("unauthorized_signup"));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      await authClient.signUp.email(
        {
          email,
          password,
          name,
        },
        {
          onSuccess: () => {
            router.push("/");
            toast.success("Sign up successful");
          },
          onError: (error) => {
            if (isUnauthorizedSignupError(error)) {
              router.push("/unauthorized" as never);
              return;
            }
            toast.error(error.error.message || error.error.statusText);
          },
        }
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await authClient.signIn.social({ provider: "google" });
    } catch (error) {
      toast.error("Google sign-in failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isPending) {
    return (
      <Loader className="pt-0">
        <div className="w-full max-w-sm flex flex-col gap-6">
          <div className="bg-muted p-2 rounded-3xl">
            <div className="rounded-2xl border border-foreground/10 bg-background p-6">
              <div className="flex flex-col items-center gap-3">
                <Skeleton className="h-7 w-44 rounded-lg" />
                <Skeleton className="h-4 w-56 rounded-lg" />
              </div>
              <div className="mt-6 space-y-4">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-24 rounded-lg" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-3 w-16 rounded-lg" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-3 w-20 rounded-lg" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                </div>
                <Skeleton className="h-10 w-full rounded-lg" />
                <Skeleton className="h-4 w-28 rounded-lg mx-auto" />
                <Skeleton className="h-10 w-full rounded-lg" />
              </div>
            </div>
            <div className="mt-4 flex justify-center">
              <Skeleton className="h-4 w-44 rounded-lg" />
            </div>
          </div>
        </div>
      </Loader>
    );
  }

  return (
    <div className={cn("flex w-full max-w-sm flex-col gap-6", className)} {...props}>
      <div className="bg-muted p-2 rounded-3xl">
        <Card className="rounded-2xl w-full">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-semibold">Create an account</CardTitle>
            <CardDescription>Sign up with your Google account</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="name">Display Name</FieldLabel>
                  <Input
                    id="name"
                    placeholder="Om Shah"
                    className="rounded-lg"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    placeholder="shahom0306@gmail.com"
                    className="rounded-lg"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </Field>
                <Field>
                  <div className="flex items-center">
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <a
                      href="#"
                      className="ml-auto text-xs text-muted-foreground underline-offset-4 hover:underline"
                    >
                      Forgot your password?
                    </a>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    required
                    className="rounded-lg"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </Field>
                <Field>
                  <Button
                    type="submit"
                    className="w-full rounded-lg"
                    disabled={isSubmitting}
                  >
                    Sign up
                  </Button>
                </Field>
                <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
                  Or continue with
                </FieldSeparator>
                <Field>
                  <Button
                    variant="outline"
                    type="button"
                    className="w-full rounded-lg cursor-pointer"
                    onClick={handleGoogleSignIn}
                    disabled={isSubmitting}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                      <path
                        d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
                        fill="currentColor"
                      />
                    </svg>
                    Sign up with Google
                  </Button>
                </Field>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
        <FieldDescription className="text-center">
          Already have an account?{" "}
          <Button
            variant="link"
            onClick={onSwitchToSignIn}
            className="rounded-lg text-muted-foreground cursor-pointer -ml-2"
          >
            Sign in
          </Button>
        </FieldDescription>
      </div>
    </div>
  );
}
