"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, LogIn, GraduationCap, ArrowLeft } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { createClient } from "@/lib/supabase/client";

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleEmailLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors(null);

    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      setErrors("Email and password are required");
      return;
    }

    if (!validateEmail(trimmedEmail)) {
      setErrors("Please enter a valid email address");
      return;
    }

    if (trimmedPassword.length < 6) {
      setErrors("Password should be at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: trimmedPassword,
      });

      if (error) {
        setErrors(error.message || "Unable to sign in with these credentials.");
        return;
      }

      router.replace("/select-session");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-4 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg border border-solid flex items-center justify-center bg-card">
              <img src="/ramas.jpeg" alt="" className="rounded-md w-full h-full object-cover" />
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-base text-foreground">
                Ramas Admin Panel
              </span>
              <span className="text-xs text-muted-foreground">
                School management dashboard
              </span>
            </div>
          </Link>

          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href="/" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to overview
            </Link>
          </Button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-md">
          <Card className="shadow-lg border-border/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="inline-flex h-9 w-9 rounded-lg bg-primary/10 items-center justify-center">
                  <GraduationCap className="h-4 w-4 text-primary" />
                </span>
                <span>Welcome back, Admin</span>
              </CardTitle>
              <CardDescription>
                Sign in to manage students, payments and term activities.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <form onSubmit={handleEmailLogin} noValidate>
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="email">Email address</FieldLabel>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="admin@ramas-school.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-9 min-h-[44px]"
                      />
                    </div>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                      <Input
                        id="password"
                        name="password"
                        type="password"
                        autoComplete="current-password"
                        placeholder="Minimum 6 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-9 min-h-[44px]"
                      />
                    </div>
                  </Field>

                  {errors && (
                    <p className="text-sm text-destructive" role="alert">
                      {errors}
                    </p>
                  )}

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[44px]"
                  >
                    <LogIn className="h-4 w-4 mr-2" />
                    {loading ? "Signing in..." : "Sign in"}
                  </Button>
                </FieldGroup>
              </form>

              <p className="text-[11px] text-muted-foreground text-center">
                By signing in you confirm that you are an authorized school
                administrator.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

