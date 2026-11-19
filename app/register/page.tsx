"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Dumbbell, Trophy, Zap, CheckCircle2 } from "lucide-react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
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

export default function RegisterPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: false });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isChecking) return null;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await apiClient("/auth/register", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });

      router.push(CONFIG.ROUTES.LOGIN);
    } catch (err: any) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* Left Side: Gym Branding & Membership Benefits */}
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
            START YOUR TRANSFORMATION TODAY.
          </h1>
          <p className="text-zinc-400 text-base">
            Create your member account to unlock full access to our training
            floor, group fitness classes, and personalized progress tracking.
          </p>

          <div className="space-y-4 pt-4 border-t border-zinc-800">
            <div className="flex items-center gap-3 text-sm text-zinc-300">
              <Zap className="h-5 w-5 text-primary shrink-0" />
              <span>Instant Digital Membership Pass Upon Activation</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-zinc-300">
              <Trophy className="h-5 w-5 text-primary shrink-0" />
              <span>Free Initial Fitness Assessment & Goal Planning</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-zinc-300">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
              <span>Flexible Monthly & Annual Membership Tiers</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-zinc-500">
          © {new Date().getFullYear()} IronCore Fitness Club. All rights reserved.
        </p>
      </div>

      {/* Right Side: Registration Form */}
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
              <CardTitle className="text-2xl font-bold">Become a Member</CardTitle>
              <CardDescription>
                Create your gym account to choose a membership plan and get started.
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleRegister}>
              <CardContent className="space-y-4">
                {error && (
                  <div className="p-3 text-sm text-red-500 bg-red-50 dark:bg-red-950/50 rounded-md border border-red-200 dark:border-red-900">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="username">Choose Username</Label>
                  <Input
                    id="username"
                    type="text"
                    placeholder="e.g. alex_fitness"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Create Password</Label>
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
                  {loading ? "Creating Membership..." : "Create Member Account"}
                </Button>

                <p className="text-sm text-center text-muted-foreground">
                  Already have a gym account?{" "}
                  <Link
                    href={CONFIG.ROUTES.LOGIN}
                    className="text-primary font-medium underline underline-offset-4 hover:opacity-80"
                  >
                    Sign In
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