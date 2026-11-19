"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dumbbell,
  QrCode,
  Calendar,
  CreditCard,
  Flame,
  CheckCircle2,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { clearTokens } from "@/lib/auth";
import { CONFIG } from "@/lib/config";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const MEMBERSHIP_PLANS = [
  {
    id: "basic",
    name: "Basic Access",
    price: "₱1,499/mo",
    description: "24/7 gym floor & locker room access",
    features: ["Unlimited Cardio & Weights", "Digital Check-In Pass"],
  },
  {
    id: "pro",
    name: "Pro Athlete",
    price: "₱2,999/mo",
    description: "Full access + unlimited group classes",
    features: [
      "Everything in Basic",
      "Unlimited HIIT, Yoga & Spin Classes",
      "1 Guest Pass / Month",
    ],
  },
  {
    id: "elite",
    name: "Elite Coaching",
    price: "₱4,999/mo",
    description: "All-inclusive training + 1-on-1 coaching",
    features: [
      "Everything in Pro",
      "2 Personal Training Sessions / Mo",
      "Custom Nutrition & Workout Plan",
    ],
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });
  const [selectedPlan, setSelectedPlan] = useState<string>("pro");
  const [checkedIn, setCheckedIn] = useState(false);

  if (isChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground animate-pulse">
          Verifying member session...
        </p>
      </div>
    );
  }

  const handleLogout = () => {
    clearTokens();
    router.push(CONFIG.ROUTES.LOGIN);
  };

  const activePlanDetails =
    MEMBERSHIP_PLANS.find((p) => p.id === selectedPlan) || MEMBERSHIP_PLANS[1];

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation Header */}
      <header className="border-b bg-zinc-950 text-white px-6 py-4">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary text-primary-foreground">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-wider uppercase">
                IRONCORE GYM
              </h1>
              <p className="text-xs text-zinc-400">Member Portal</p>
            </div>
          </div>

          <Button
            variant="destructive"
            size="sm"
            onClick={handleLogout}
            className="gap-2"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto p-6 sm:p-8 space-y-8">
        {/* Welcome & Session Status Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Welcome back!</h2>
            <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Active JWT session verified in LocalStorage.
            </p>
          </div>

          <Button
            onClick={() => setCheckedIn(!checkedIn)}
            variant={checkedIn ? "outline" : "default"}
            className="gap-2 font-semibold"
          >
            <QrCode className="h-4 w-4" />
            {checkedIn ? "Checked In Today ✓" : "Quick Club Check-In"}
          </Button>
        </div>

        {/* Overview Stats Grid */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Current Membership
              </CardTitle>
              <CreditCard className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activePlanDetails.name}</div>
              <p className="text-xs text-emerald-600 font-medium mt-1">
                ● Active ({activePlanDetails.price})
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Club Check-Ins
              </CardTitle>
              <Flame className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {checkedIn ? "13 Workouts" : "12 Workouts"}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                This month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Next Billing Date
              </CardTitle>
              <Calendar className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Dec 19, 2026</div>
              <p className="text-xs text-muted-foreground mt-1">
                Auto-renewal enabled
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Membership Tiers Section */}
        <div className="space-y-4">
          <div>
            <h3 className="text-xl font-bold tracking-tight">
              Membership Tiers
            </h3>
            <p className="text-sm text-muted-foreground">
              Switch or upgrade your gym membership plan anytime.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {MEMBERSHIP_PLANS.map((plan) => {
              const isCurrent = selectedPlan === plan.id;
              return (
                <Card
                  key={plan.id}
                  className={`flex flex-col justify-between transition-all ${
                    isCurrent
                      ? "border-primary ring-1 ring-primary shadow-md"
                      : "border-border/60"
                  }`}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{plan.name}</CardTitle>
                      {isCurrent && (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground">
                          Current
                        </span>
                      )}
                    </div>
                    <div className="text-2xl font-extrabold pt-2">
                      {plan.price}
                    </div>
                    <CardDescription>{plan.description}</CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-2">
                    {plan.features.map((feature, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 text-sm text-muted-foreground"
                      >
                        <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </CardContent>

                  <CardFooter>
                    <Button
                      className="w-full"
                      variant={isCurrent ? "secondary" : "default"}
                      disabled={isCurrent}
                      onClick={() => setSelectedPlan(plan.id)}
                    >
                      {isCurrent ? "Active Plan" : "Select Plan"}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}