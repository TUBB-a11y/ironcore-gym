"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Dumbbell, ShieldCheck, Flame, CalendarCheck } from "lucide-react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
import { setTokens } from "@/lib/auth";
import { CONFIG } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface LoginResponse {
  accessToken: string;
  refreshToken?: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: false });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isChecking) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await apiClient<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });

      setTokens(data.accessToken, data.refreshToken);
      router.push(CONFIG.ROUTES.DASHBOARD);
    } catch (err: any) {
      setError(err.message || "Invalid member credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* Left Side: Gym Branding & Member Perks */}
      <div className="hidden lg:flex flex-col justify-between bg-zinc-950 text-white p-12 border-r border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary text-primary-foreground">
            <Dumbbell className="h-6 w-6" />
          </div>
          <span className="text-xl font-extrabold tracking-wider uppercase">
            IRONCORE GYM
          </span>
        </div>

        <div className="space-y-6 max-w-md">
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
            PUSH PAST YOUR LIMITS.
          </h1>
          <p className="text-zinc-400 text-base">
            Sign in to your member portal to manage your gym pass, book training
            sessions, and track your membership status.
          </p>

          <div className="space-y-4 pt-4 border-t border-zinc-800">
            <div className="flex items-center gap-3 text-sm text-zinc-300">
              <Flame className="h-5 w-5 text-primary shrink-0" />
              <span>24/7 Club Access & Digital Check-In Pass</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-zinc-300">
              <CalendarCheck className="h-5 w-5 text-primary shrink-0" />
              <span>Book Group Classes & Personal Trainers</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-zinc-300">
              <ShieldCheck className="h-5 w-5 text-primary shrink-0" />
              <span>Manage Billing & Membership Tier Upgrades</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-zinc-500">
          © {new Date().getFullYear()} IronCore Fitness Club. All rights reserved.
        </p>
      </div>

      {/* Right Side: Login Form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Logo Header */}
          <div className="flex lg:hidden items-center justify-center gap-2 mb-4">
            <div className="p-2 rounded-lg bg-primary text-primary-foreground">
              <Dumbbell className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-wider uppercase">
              IRONCORE GYM
            </span>
          </div>

          <Card className="border-border/60 shadow-lg">
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl font-bold">Member Sign In</CardTitle>
              <CardDescription>
                Enter your username and password to access your gym account.
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleLogin}>
              <CardContent className="space-y-4">
                {error && (
                  <div className="p-3 text-sm text-red-500 bg-red-50 dark:bg-red-950/50 rounded-md border border-red-200 dark:border-red-900">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="username">Member Username</Label>
                  <Input
                    id="username"
                    type="text"
                    placeholder="e.g. john_doe"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>
              </CardContent>

              <CardFooter className="flex flex-col gap-4">
                <Button
                  type="submit"
                  className="w-full font-semibold"
                  disabled={loading}
                >
                  {loading ? "Checking Membership..." : "Access Member Portal"}
                </Button>

                <p className="text-sm text-center text-muted-foreground">
                  Not a member yet?{" "}
                  <Link
                    href={CONFIG.ROUTES.REGISTER}
                    className="text-primary font-medium underline underline-offset-4 hover:opacity-80"
                  >
                    Join the Gym
                  </Link>
                </p>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
