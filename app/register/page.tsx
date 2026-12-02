"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Dumbbell,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { apiClient } from "@/lib/api";
import { CONFIG } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await apiClient(CONFIG.ENDPOINTS.REGISTER, {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });

      setSuccess("Account created! Redirecting to sign in...");
      setTimeout(() => {
        router.push(CONFIG.ROUTES.LOGIN);
      }, 1200);
    } catch (err: any) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-zinc-50 dark:bg-zinc-950">
      {/* Left Brand Showcase with Gym Background Photo */}
      <div className="relative hidden lg:flex flex-col justify-between p-12 text-white overflow-hidden bg-zinc-950">
        {/* Background Gym Image */}
        <img
          src="https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1920&auto=format&fit=crop"
          alt="Athlete training at IronCore Gym"
          className="absolute inset-0 h-full w-full object-cover object-center scale-105 opacity-45"
        />
        {/* Layered Dark Vignette & Gradient Overlays for Readability */}
        <div className="absolute inset-0 bg-linear-to-t from-zinc-950 via-zinc-950/75 to-zinc-950/50" />
        <div className="absolute inset-0 bg-linear-to-r from-zinc-950/80 via-transparent to-zinc-950/40" />

        {/* Top Brand Header */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 border border-white/15 backdrop-blur-md shadow-lg">
            <Dumbbell className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="font-bold tracking-widest text-sm uppercase block">
              IRONCORE GYM
            </span>
            <span className="text-[11px] text-zinc-400 tracking-wide">
              PERFORMANCE &amp; STRENGTH CLUB
            </span>
          </div>
        </div>

        {/* Center Hero Copy */}
        <div className="relative z-10 max-w-lg space-y-6 my-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-xs font-medium text-zinc-200">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            New Member Enrollment Open
          </div>

          <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.1] uppercase">
            START YOUR <br />
            <span className="text-transparent bg-clip-text bg-linear-to-r from-white via-zinc-200 to-zinc-400">
              TRANSFORMATION TODAY.
            </span>
          </h1>

          <p className="text-zinc-300 text-sm xl:text-base leading-relaxed">
            Create your member account to unlock full access to our training
            floor, group fitness classes, and personalized progress tracking.
          </p>

          <div className="pt-4 border-t border-white/10 space-y-3.5 text-sm text-zinc-200">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-amber-400" />
              </div>
              <span>Instant Digital Membership Pass Upon Activation</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4 text-emerald-400" />
              </div>
              <span>Free Initial Fitness Assessment &amp; Goal Planning</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
              </div>
              <span>Flexible Monthly &amp; Annual Membership Tiers</span>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="relative z-10 flex items-center justify-between text-xs text-zinc-400">
          <span>© 2026 IronCore Fitness Club. All rights reserved.</span>
          <span className="hidden xl:inline text-zinc-500">
            Strength • Conditioning • Community
          </span>
        </div>
      </div>

      {/* Right Sign-Up Form Section */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12 bg-white dark:bg-zinc-950">
        {/* Mobile Brand Header */}
        <div className="flex lg:hidden items-center gap-2.5 mb-8">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-900">
            <Dumbbell className="h-5 w-5" />
          </div>
          <span className="font-bold tracking-wider text-sm uppercase">
            IRONCORE GYM
          </span>
        </div>

        <div className="w-full max-w-100 space-y-6">
          <div className="space-y-2 text-center sm:text-left">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Become a Member
            </h2>
            <p className="text-sm text-muted-foreground">
              Create your gym account to choose a membership plan and get
              started.
            </p>
          </div>

          {error && (
            <div className="p-3.5 text-sm text-red-700 bg-red-50 dark:bg-red-950/50 dark:text-red-300 rounded-xl border border-red-200 dark:border-red-900">
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 p-3.5 text-sm text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300 rounded-xl border border-emerald-200 dark:border-emerald-900">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Choose Username</Label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="username"
                  type="text"
                  placeholder="e.g. fimperial"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pl-10 h-11 rounded-xl"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Create Password</Label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 rounded-xl"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl font-semibold bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 transition-all shadow-sm mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating Membership...
                </>
              ) : (
                <>
                  Create Gym Account
                  <ArrowRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          </form>

          <div className="pt-2 text-center text-sm text-muted-foreground">
            Already have a gym account?{" "}
            <Link
              href={CONFIG.ROUTES.LOGIN}
              className="font-semibold text-foreground underline underline-offset-4 hover:opacity-80"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}