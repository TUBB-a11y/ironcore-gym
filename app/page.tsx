// app/page.tsx
"use client";

import Link from "next/link";
import { Dumbbell, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CONFIG } from "@/lib/config";

export default function HomePage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-6 text-zinc-100 overflow-hidden">
      <img
        src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1920&auto=format&fit=crop"
        alt="IronCore Gym"
        className="absolute inset-0 h-full w-full object-cover opacity-20"
      />
      <div className="absolute inset-0 bg-linear-to-b from-zinc-950/80 via-zinc-950/90 to-zinc-950" />

      <div className="relative z-10 max-w-xl text-center space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md">
          <Dumbbell className="h-7 w-7 text-white" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
            Performance &amp; Strength Club
          </p>
          <h1 className="text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white">
            IRONCORE GYM
          </h1>
          <p className="text-sm sm:text-base text-zinc-400">
            Staff &amp; Member Command Portal. Manage trainers, contracts,
            membership tiers, and trainee coaching assignments.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href={CONFIG.ROUTES.LOGIN}>
            <Button className="bg-white hover:bg-zinc-200 text-zinc-950 font-semibold rounded-xl h-11 px-6">
              Sign In to Portal
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
          <Link href={CONFIG.ROUTES.REGISTER}>
            <Button
              variant="outline"
              className="bg-zinc-900/80 border-zinc-700 text-zinc-200 hover:bg-zinc-800 hover:text-white rounded-xl h-11 px-6"
            >
              Register Staff Account
            </Button>
          </Link>
        </div>

        <div className="pt-4 flex items-center justify-center gap-2 text-xs text-zinc-500">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Authorized IronCore Personnel Only</span>
        </div>
      </div>
    </div>
  );
}