// app/dashboard/page.tsx
"use client";

import { clearTokens } from "@/lib/auth";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  Calendar,
  Camera,
  CheckCircle2,
  Crown,
  Dumbbell,
  Eye,
  LogOut,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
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
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Trainer {
  trainer_ID: number;
  trainer_name: string;
  contact_num: string;
  trainer_type: string;
  Start_Date: string;
  End_Date: string;
}

interface Member {
  member_ID: number;
  First_Name: string;
  Last_Name: string;
  Contact_Number?: string;
  Email?: string;
  trainer_ID?: number | null;
}

const TRAINER_ROLES = [
  "Coach",
  "Personal Trainer",
  "Strength & Conditioning",
  "Group Fitness Instructor",
  "CrossFit Coach",
  "Nutrition & Wellness Coach",
] as const;

const MEMBERSHIP_TYPES = [
  "Basic / Walk-In",
  "Standard Monthly",
  "VIP All-Access",
  "Annual Pro",
] as const;

const STORAGE_KEYS = {
  COACH_MAP: "ironcore_member_coach_map",
  MEMBERSHIP_MAP: "ironcore_member_tier_map",
  TRAINER_PHOTOS: "ironcore_trainer_photos_map",
  MEMBER_PHOTOS: "ironcore_member_photos_map",
} as const;

// Helper to compress and resize uploaded image to a clean 200x200 JPEG data URL
function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported"));
          return;
        }
        // Center-crop to square
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => reject(new Error("Invalid image file"));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export default function DashboardPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });

  // Active tab: "trainers" or "members"
  const [activeTab, setActiveTab] = useState<"trainers" | "members">("trainers");

  // Shared UI states
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Trainers states
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [selectedTrainer, setSelectedTrainer] = useState<Trainer | null>(null);
  const [isTrainerFormOpen, setIsTrainerFormOpen] = useState(false);
  const [editingTrainerId, setEditingTrainerId] = useState<number | null>(null);
  const [trainerId, setTrainerId] = useState("");
  const [trainerName, setTrainerName] = useState("");
  const [contactNum, setContactNum] = useState("");
  const [trainerType, setTrainerType] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [trainerPhotoDraft, setTrainerPhotoDraft] = useState<string>("");

  // Members (Trainees) states
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [isMemberFormOpen, setIsMemberFormOpen] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [memberId, setMemberId] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [memberContact, setMemberContact] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [assignedTrainerId, setAssignedTrainerId] = useState<string>("");
  const [membershipType, setMembershipType] =
    useState<string>("Standard Monthly");
  const [memberPhotoDraft, setMemberPhotoDraft] = useState<string>("");

  // Local persistence maps
  const [coachAssignments, setCoachAssignments] = useState<
    Record<number, number>
  >({});
  const [membershipTiers, setMembershipTiers] = useState<
    Record<number, string>
  >({});
  const [trainerPhotos, setTrainerPhotos] = useState<Record<number, string>>(
    {}
  );
  const [memberPhotos, setMemberPhotos] = useState<Record<number, string>>({});

  // Load local maps on mount
  useEffect(() => {
    try {
      const savedCoaches = localStorage.getItem(STORAGE_KEYS.COACH_MAP);
      if (savedCoaches) setCoachAssignments(JSON.parse(savedCoaches));

      const savedTiers = localStorage.getItem(STORAGE_KEYS.MEMBERSHIP_MAP);
      if (savedTiers) setMembershipTiers(JSON.parse(savedTiers));

      const savedTrainerPhotos = localStorage.getItem(
        STORAGE_KEYS.TRAINER_PHOTOS
      );
      if (savedTrainerPhotos) setTrainerPhotos(JSON.parse(savedTrainerPhotos));

      const savedMemberPhotos = localStorage.getItem(
        STORAGE_KEYS.MEMBER_PHOTOS
      );
      if (savedMemberPhotos) setMemberPhotos(JSON.parse(savedMemberPhotos));
    } catch {
      // Ignore storage read errors
    }
  }, []);

  const updateStorageMap = <T,>(
    key: string,
    setter: React.Dispatch<React.SetStateAction<Record<number, T>>>,
    id: number,
    value: T | null
  ) => {
    setter((prev) => {
      const updated = { ...prev };
      if (value !== null && value !== "") {
        updated[id] = value;
      } else {
        delete updated[id];
      }
      try {
        localStorage.setItem(key, JSON.stringify(updated));
      } catch {
        // Ignore storage quota errors
      }
      return updated;
    });
  };

  // Fetch All Data (Trainers + Members)
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [trainersData, membersData] = await Promise.all([
        apiClient<Trainer[]>(CONFIG.ENDPOINTS.TRAINERS, {
          method: "GET",
          requiresAuth: true,
        }),
        apiClient<Member[]>(CONFIG.ENDPOINTS.MEMBERS, {
          method: "GET",
          requiresAuth: true,
        }),
      ]);
      setTrainers(Array.isArray(trainersData) ? trainersData : []);
      setMembers(Array.isArray(membersData) ? membersData : []);
    } catch (err: any) {
      setError(err.message || "Failed to load gym directory data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isChecking) {
      fetchAllData();
    }
  }, [isChecking, fetchAllData]);

  // Switch Tab Handler
  const handleTabSwitch = (tab: "trainers" | "members") => {
    setActiveTab(tab);
    setSearchQuery("");
    setSelectedTrainer(null);
    setSelectedMember(null);
    setIsTrainerFormOpen(false);
    setIsMemberFormOpen(false);
    setError("");
    setSuccess("");
  };

  // ==================== HELPERS ====================
  const isContractActive = (endDateStr?: string) => {
    if (!endDateStr) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return new Date(endDateStr) >= today;
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getInitials = (name: string) => {
    return name
      .trim()
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getAssignedTrainer = useCallback(
    (member: Member): Trainer | undefined => {
      const tId = member.trainer_ID ?? coachAssignments[member.member_ID];
      if (!tId) return undefined;
      return trainers.find((t) => t.trainer_ID === Number(tId));
    },
    [coachAssignments, trainers]
  );

  const getMembershipBadgeStyle = (tier?: string) => {
    switch (tier) {
      case "VIP All-Access":
        return "bg-amber-500/15 text-amber-300 border-amber-500/30";
      case "Annual Pro":
        return "bg-purple-500/15 text-purple-300 border-purple-500/30";
      case "Standard Monthly":
        return "bg-sky-500/15 text-sky-300 border-sky-500/30";
      default:
        return "bg-zinc-800 text-zinc-300 border-zinc-700";
    }
  };

  const previewSelectedCoach = useMemo(() => {
    if (!assignedTrainerId) return undefined;
    return trainers.find((t) => t.trainer_ID === Number(assignedTrainerId));
  }, [assignedTrainerId, trainers]);

  // Photo upload handlers
  const handleTrainerPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setTrainerPhotoDraft(dataUrl);
    } catch (err: any) {
      setError(err.message || "Could not process image.");
    }
  };

  const handleMemberPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setMemberPhotoDraft(dataUrl);
    } catch (err: any) {
      setError(err.message || "Could not process image.");
    }
  };

  // ==================== TRAINERS HANDLERS ====================
  const handleViewTrainer = async (id: number) => {
    setError("");
    setSuccess("");
    try {
      const data = await apiClient<Trainer>(
        `${CONFIG.ENDPOINTS.TRAINERS}/${id}`,
        { method: "GET", requiresAuth: true }
      );
      setSelectedTrainer(data);
    } catch (err: any) {
      setError(err.message || "Failed to load trainer details.");
    }
  };

  const openCreateTrainerForm = () => {
    setEditingTrainerId(null);
    setTrainerId("");
    setTrainerName("");
    setContactNum("");
    setTrainerType("");
    setStartDate("");
    setEndDate("");
    setTrainerPhotoDraft("");
    setSelectedTrainer(null);
    setError("");
    setSuccess("");
    setIsTrainerFormOpen(true);
  };

  const openEditTrainerForm = (trainer: Trainer) => {
    setEditingTrainerId(trainer.trainer_ID);
    setTrainerId(String(trainer.trainer_ID));
    setTrainerName(trainer.trainer_name);
    setContactNum(trainer.contact_num);
    setTrainerType(trainer.trainer_type);
    setStartDate(trainer.Start_Date ? trainer.Start_Date.split("T")[0] : "");
    setEndDate(trainer.End_Date ? trainer.End_Date.split("T")[0] : "");
    setTrainerPhotoDraft(trainerPhotos[trainer.trainer_ID] || "");
    setSelectedTrainer(null);
    setError("");
    setSuccess("");
    setIsTrainerFormOpen(true);
  };

  const closeTrainerForm = () => {
    setIsTrainerFormOpen(false);
    setEditingTrainerId(null);
    setTrainerPhotoDraft("");
  };

  const handleTrainerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    const numericId = Number(trainerId);
    const payload = {
      trainer_ID: numericId,
      trainer_name: trainerName,
      contact_num: contactNum,
      trainer_type: trainerType,
      Start_Date: startDate,
      End_Date: endDate,
    };

    try {
      if (editingTrainerId !== null) {
        await apiClient(`${CONFIG.ENDPOINTS.TRAINERS}/${editingTrainerId}`, {
          method: "PUT",
          requiresAuth: true,
          body: JSON.stringify(payload),
        });
        updateStorageMap(
          STORAGE_KEYS.TRAINER_PHOTOS,
          setTrainerPhotos,
          editingTrainerId,
          trainerPhotoDraft || null
        );
        setSuccess(`Trainer #${editingTrainerId} updated successfully.`);
      } else {
        await apiClient(CONFIG.ENDPOINTS.TRAINERS, {
          method: "POST",
          requiresAuth: true,
          body: JSON.stringify(payload),
        });
        updateStorageMap(
          STORAGE_KEYS.TRAINER_PHOTOS,
          setTrainerPhotos,
          numericId,
          trainerPhotoDraft || null
        );
        setSuccess("New trainer added to the roster.");
      }
      closeTrainerForm();
      await fetchAllData();
    } catch (err: any) {
      setError(err.message || "Trainer operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTrainer = async (id: number) => {
    if (!window.confirm(`Remove Trainer #${id} from the roster?`)) return;
    setError("");
    setSuccess("");
    try {
      await apiClient(`${CONFIG.ENDPOINTS.TRAINERS}/${id}`, {
        method: "DELETE",
        requiresAuth: true,
      });
      updateStorageMap(
        STORAGE_KEYS.TRAINER_PHOTOS,
        setTrainerPhotos,
        id,
        null
      );
      if (selectedTrainer?.trainer_ID === id) setSelectedTrainer(null);
      setSuccess(`Trainer #${id} deleted successfully.`);
      await fetchAllData();
    } catch (err: any) {
      setError(err.message || "Failed to delete trainer.");
    }
  };

  // ==================== MEMBERS (TRAINEES) HANDLERS ====================
  const handleViewMember = async (id: number) => {
    setError("");
    setSuccess("");
    try {
      const data = await apiClient<Member>(
        `${CONFIG.ENDPOINTS.MEMBERS}/${id}`,
        { method: "GET", requiresAuth: true }
      );
      setSelectedMember(data);
    } catch (err: any) {
      setError(err.message || "Failed to load trainee details.");
    }
  };

  const openCreateMemberForm = () => {
    setEditingMemberId(null);
    setMemberId("");
    setFirstName("");
    setLastName("");
    setMemberContact("");
    setMemberEmail("");
    setAssignedTrainerId("");
    setMembershipType("Standard Monthly");
    setMemberPhotoDraft("");
    setSelectedMember(null);
    setError("");
    setSuccess("");
    setIsMemberFormOpen(true);
  };

  const openEditMemberForm = (member: Member) => {
    setEditingMemberId(member.member_ID);
    setMemberId(String(member.member_ID));
    setFirstName(member.First_Name);
    setLastName(member.Last_Name);
    setMemberContact(member.Contact_Number || "");
    setMemberEmail(member.Email || "");
    const existingTrainerId =
      member.trainer_ID ?? coachAssignments[member.member_ID];
    setAssignedTrainerId(existingTrainerId ? String(existingTrainerId) : "");
    setMembershipType(
      membershipTiers[member.member_ID] || "Standard Monthly"
    );
    setMemberPhotoDraft(memberPhotos[member.member_ID] || "");
    setSelectedMember(null);
    setError("");
    setSuccess("");
    setIsMemberFormOpen(true);
  };

  const closeMemberForm = () => {
    setIsMemberFormOpen(false);
    setEditingMemberId(null);
    setAssignedTrainerId("");
    setMemberPhotoDraft("");
  };

  const handleMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    const numericMemberId = Number(memberId);
    const payload = {
      member_ID: numericMemberId,
      First_Name: firstName,
      Last_Name: lastName,
      Contact_Number: memberContact || undefined,
      Email: memberEmail || undefined,
    };

    try {
      if (editingMemberId !== null) {
        await apiClient(`${CONFIG.ENDPOINTS.MEMBERS}/${editingMemberId}`, {
          method: "PUT",
          requiresAuth: true,
          body: JSON.stringify(payload),
        });
        updateStorageMap(
          STORAGE_KEYS.COACH_MAP,
          setCoachAssignments,
          editingMemberId,
          assignedTrainerId ? Number(assignedTrainerId) : null
        );
        updateStorageMap(
          STORAGE_KEYS.MEMBERSHIP_MAP,
          setMembershipTiers,
          editingMemberId,
          membershipType
        );
        updateStorageMap(
          STORAGE_KEYS.MEMBER_PHOTOS,
          setMemberPhotos,
          editingMemberId,
          memberPhotoDraft || null
        );
        setSuccess(`Trainee #${editingMemberId} updated successfully.`);
      } else {
        await apiClient(CONFIG.ENDPOINTS.MEMBERS, {
          method: "POST",
          requiresAuth: true,
          body: JSON.stringify(payload),
        });
        updateStorageMap(
          STORAGE_KEYS.COACH_MAP,
          setCoachAssignments,
          numericMemberId,
          assignedTrainerId ? Number(assignedTrainerId) : null
        );
        updateStorageMap(
          STORAGE_KEYS.MEMBERSHIP_MAP,
          setMembershipTiers,
          numericMemberId,
          membershipType
        );
        updateStorageMap(
          STORAGE_KEYS.MEMBER_PHOTOS,
          setMemberPhotos,
          numericMemberId,
          memberPhotoDraft || null
        );
        setSuccess("New trainee registered successfully.");
      }
      closeMemberForm();
      await fetchAllData();
    } catch (err: any) {
      setError(err.message || "Trainee operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMember = async (id: number) => {
    if (!window.confirm(`Remove Trainee #${id} from IronCore Gym?`)) return;
    setError("");
    setSuccess("");
    try {
      await apiClient(`${CONFIG.ENDPOINTS.MEMBERS}/${id}`, {
        method: "DELETE",
        requiresAuth: true,
      });
      updateStorageMap(STORAGE_KEYS.COACH_MAP, setCoachAssignments, id, null);
      updateStorageMap(
        STORAGE_KEYS.MEMBERSHIP_MAP,
        setMembershipTiers,
        id,
        null
      );
      updateStorageMap(STORAGE_KEYS.MEMBER_PHOTOS, setMemberPhotos, id, null);
      if (selectedMember?.member_ID === id) setSelectedMember(null);
      setSuccess(`Trainee #${id} deleted successfully.`);
      await fetchAllData();
    } catch (err: any) {
      setError(err.message || "Failed to delete trainee.");
    }
  };

  const handleLogout = () => {
    clearTokens();
    router.push(CONFIG.ROUTES.LOGIN);
  };

  const stats = useMemo(() => {
    const activeTrainers = trainers.filter((t) =>
      isContractActive(t.End_Date)
    ).length;
    return {
      totalTrainers: trainers.length,
      activeTrainers,
      totalMembers: members.length,
    };
  }, [trainers, members]);

  const filteredTrainers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return trainers;
    return trainers.filter(
      (t) =>
        t.trainer_name.toLowerCase().includes(q) ||
        t.trainer_type.toLowerCase().includes(q) ||
        String(t.trainer_ID).includes(q) ||
        t.contact_num.includes(q)
    );
  }, [trainers, searchQuery]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return members;
    return members.filter((m) => {
      const coach = getAssignedTrainer(m);
      const tier = membershipTiers[m.member_ID] || "";
      return (
        `${m.First_Name} ${m.Last_Name}`.toLowerCase().includes(q) ||
        String(m.member_ID).includes(q) ||
        tier.toLowerCase().includes(q) ||
        (m.Email && m.Email.toLowerCase().includes(q)) ||
        (m.Contact_Number && m.Contact_Number.includes(q)) ||
        (coach &&
          (coach.trainer_name.toLowerCase().includes(q) ||
            coach.trainer_type.toLowerCase().includes(q)))
      );
    });
  }, [members, searchQuery, getAssignedTrainer, membershipTiers]);

  if (isChecking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 text-zinc-100 gap-3">
        <RefreshCw className="w-6 h-6 animate-spin text-zinc-400" />
        <p className="text-sm text-zinc-400 tracking-wide">
          Verifying IronCore session...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-white selection:text-zinc-900">
      {/* Dark Hero Header Banner */}
      <div className="relative border-b border-zinc-800/80 bg-zinc-950 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1920&auto=format&fit=crop"
          alt="IronCore Gym Floor"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-25"
        />
        <div className="absolute inset-0 bg-linear-to-b from-zinc-950/75 via-zinc-950/85 to-zinc-950" />
        <div className="absolute inset-0 bg-linear-to-r from-zinc-950/90 via-transparent to-zinc-950/90" />

        {/* Top Navigation Bar */}
        <nav className="relative z-10 border-b border-white/10 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 border border-white/15 backdrop-blur-md shadow-lg">
                <Dumbbell className="h-5 w-5 text-white" />
              </div>
              <div>
                <span className="font-bold tracking-widest text-sm uppercase block leading-none text-white">
                  IRONCORE GYM
                </span>
                <span className="text-[11px] text-zinc-400 tracking-wide">
                  COMMAND &amp; ROSTER PORTAL
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                System Online
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-zinc-300 hover:text-red-400 hover:bg-red-950/40 border border-transparent hover:border-red-900/50 rounded-xl"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </nav>

        {/* Hero Title & Segmented Controls */}
        <div className="relative z-10 max-w-6xl mx-auto px-6 pt-10 pb-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                Performance &amp; Strength Club
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight uppercase text-white">
                {activeTab === "trainers"
                  ? "Trainer Roster"
                  : "Trainees & Members"}
              </h1>
              <p className="text-sm text-zinc-400 max-w-xl">
                {activeTab === "trainers"
                  ? "Manage coaching staff, specialty roles, photos, and contract durations."
                  : "Register gym trainees, assign membership tiers, and pair them with the right coach."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Segmented Tab Control */}
              <div className="inline-flex rounded-xl bg-zinc-900/90 p-1 border border-zinc-800 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => handleTabSwitch("trainers")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    activeTab === "trainers"
                      ? "bg-white text-zinc-950 shadow-sm"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                  Trainers ({stats.totalTrainers})
                </button>
                <button
                  type="button"
                  onClick={() => handleTabSwitch("members")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    activeTab === "members"
                      ? "bg-white text-zinc-950 shadow-sm"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Trainees ({stats.totalMembers})
                </button>
              </div>

              <Button
                variant="outline"
                onClick={fetchAllData}
                disabled={loading}
                className="bg-zinc-900/80 border-zinc-700 text-zinc-200 hover:bg-zinc-800 hover:text-white rounded-xl h-10"
              >
                <RefreshCw
                  className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>

              <Button
                onClick={
                  activeTab === "trainers"
                    ? openCreateTrainerForm
                    : openCreateMemberForm
                }
                className="bg-white hover:bg-zinc-200 text-zinc-950 font-semibold rounded-xl h-10 shadow-md"
              >
                <Plus className="w-4 h-4 mr-2" />
                {activeTab === "trainers" ? "Add Trainer" : "Add Trainee"}
              </Button>
            </div>
          </div>

          {/* Frosted Glass KPI Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card
              onClick={() => handleTabSwitch("trainers")}
              className={`cursor-pointer transition-all bg-zinc-900/75 backdrop-blur-md border-zinc-800 text-zinc-100 ${
                activeTab === "trainers"
                  ? "ring-2 ring-white/30 border-zinc-700"
                  : "hover:border-zinc-700"
              }`}
            >
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Total Trainers
                  </p>
                  <p className="text-3xl font-extrabold mt-1 text-white">
                    {stats.totalTrainers}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center text-white">
                  <Dumbbell className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-zinc-900/75 backdrop-blur-md border-zinc-800 text-zinc-100">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Active Contracts
                  </p>
                  <p className="text-3xl font-extrabold mt-1 text-emerald-400">
                    {stats.activeTrainers}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Calendar className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>

            <Card
              onClick={() => handleTabSwitch("members")}
              className={`cursor-pointer transition-all bg-zinc-900/75 backdrop-blur-md border-zinc-800 text-zinc-100 ${
                activeTab === "members"
                  ? "ring-2 ring-white/30 border-zinc-700"
                  : "hover:border-zinc-700"
              }`}
            >
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Registered Trainees
                  </p>
                  <p className="text-3xl font-extrabold mt-1 text-sky-400">
                    {stats.totalMembers}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
                  <UserPlus className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Main Content Workspace */}
      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* Status Alerts */}
        {error && (
          <div className="flex items-center justify-between p-4 text-sm text-red-300 bg-red-950/60 rounded-xl border border-red-900/80">
            <div className="flex items-center gap-2.5">
              <XCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => setError("")}
              className="text-red-400 hover:text-red-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center justify-between p-4 text-sm text-emerald-300 bg-emerald-950/60 rounded-xl border border-emerald-900/80">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{success}</span>
            </div>
            <button
              onClick={() => setSuccess("")}
              className="text-emerald-400 hover:text-emerald-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ==================== TRAINERS TAB ==================== */}
        {activeTab === "trainers" && (
          <>
            {/* Trainer Create / Edit Form */}
            {isTrainerFormOpen && (
              <Card className="bg-zinc-900 border-zinc-800 text-zinc-100 shadow-xl overflow-hidden">
                <CardHeader className="bg-zinc-950/60 border-b border-zinc-800 flex flex-row items-center justify-between py-4">
                  <div>
                    <CardTitle className="text-lg text-white">
                      {editingTrainerId !== null
                        ? `Edit Trainer Profile (#${editingTrainerId})`
                        : "Register New Trainer"}
                    </CardTitle>
                    <CardDescription className="text-zinc-400">
                      Attach a profile photo and enter the trainer&apos;s
                      details, role, and contract dates.
                    </CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={closeTrainerForm}
                    className="text-zinc-400 hover:text-white hover:bg-zinc-800"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="pt-6">
                  <form onSubmit={handleTrainerSubmit} className="space-y-6">
                    {/* Profile Photo Upload Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-zinc-950/80 border border-zinc-800">
                      <div className="relative h-16 w-16 rounded-full bg-zinc-800 border border-zinc-700 overflow-hidden flex items-center justify-center shrink-0">
                        {trainerPhotoDraft ? (
                          <img
                            src={trainerPhotoDraft}
                            alt="Trainer preview"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Camera className="w-6 h-6 text-zinc-400" />
                        )}
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <Label
                          htmlFor="trainer_photo"
                          className="text-zinc-200 font-medium block"
                        >
                          Trainer Profile Photo{" "}
                          <span className="text-zinc-500 font-normal">
                            (Optional)
                          </span>
                        </Label>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Input
                            id="trainer_photo"
                            type="file"
                            accept="image/*"
                            onChange={handleTrainerPhotoUpload}
                            className="max-w-xs bg-zinc-900 border-zinc-700 text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-1 file:text-xs file:font-semibold file:text-zinc-950 hover:file:bg-zinc-200 cursor-pointer h-9"
                          />
                          {trainerPhotoDraft && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setTrainerPhotoDraft("")}
                              className="text-xs text-red-400 hover:text-red-300 hover:bg-red-950/40"
                            >
                              Remove Photo
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="trainer_ID" className="text-zinc-300">
                          Trainer ID
                        </Label>
                        <Input
                          id="trainer_ID"
                          type="number"
                          placeholder="e.g. 101"
                          value={trainerId}
                          onChange={(e) => setTrainerId(e.target.value)}
                          disabled={editingTrainerId !== null}
                          className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 rounded-xl h-10"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="trainer_name" className="text-zinc-300">
                          Full Name
                        </Label>
                        <Input
                          id="trainer_name"
                          placeholder="e.g. Stephen Llaban"
                          value={trainerName}
                          onChange={(e) => setTrainerName(e.target.value)}
                          className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 rounded-xl h-10"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="trainer_type" className="text-zinc-300">
                          Specialty / Role
                        </Label>
                        <select
                          id="trainer_type"
                          value={trainerType}
                          onChange={(e) => setTrainerType(e.target.value)}
                          required
                          className="flex h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1 text-sm text-white shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <option value="" disabled>
                            Select a role...
                          </option>
                          {TRAINER_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                          {trainerType &&
                            !TRAINER_ROLES.includes(
                              trainerType as (typeof TRAINER_ROLES)[number]
                            ) && (
                              <option value={trainerType}>{trainerType}</option>
                            )}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="contact_num" className="text-zinc-300">
                          Contact Number
                        </Label>
                        <Input
                          id="contact_num"
                          placeholder="e.g. 0912 345 6789"
                          value={contactNum}
                          onChange={(e) => setContactNum(e.target.value)}
                          className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 rounded-xl h-10"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="Start_Date" className="text-zinc-300">
                          Contract Start
                        </Label>
                        <Input
                          id="Start_Date"
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="bg-zinc-950 border-zinc-800 text-white rounded-xl h-10"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="End_Date" className="text-zinc-300">
                          Contract End
                        </Label>
                        <Input
                          id="End_Date"
                          type="date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="bg-zinc-950 border-zinc-800 text-white rounded-xl h-10"
                          required
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2.5 pt-3 border-t border-zinc-800">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={closeTrainerForm}
                        className="bg-transparent border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white rounded-xl"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={submitting}
                        className="bg-white hover:bg-zinc-200 text-zinc-950 font-semibold rounded-xl"
                      >
                        {submitting
                          ? "Saving..."
                          : editingTrainerId !== null
                          ? "Save Changes"
                          : "Save Trainer"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            {/* Trainer Detail Card */}
            {selectedTrainer && (
              <Card className="bg-zinc-900 border-zinc-800 text-zinc-100 shadow-xl overflow-hidden">
                <CardHeader className="bg-zinc-950/60 border-b border-zinc-800 flex flex-row items-center justify-between py-4">
                  <div className="flex items-center gap-3.5">
                    {trainerPhotos[selectedTrainer.trainer_ID] ? (
                      <img
                        src={trainerPhotos[selectedTrainer.trainer_ID]}
                        alt={selectedTrainer.trainer_name}
                        className="h-12 w-12 rounded-full object-cover border border-white/20"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-white text-zinc-950 flex items-center justify-center font-bold text-sm">
                        {getInitials(selectedTrainer.trainer_name)}
                      </div>
                    )}
                    <div>
                      <CardTitle className="text-lg text-white">
                        {selectedTrainer.trainer_name}
                      </CardTitle>
                      <CardDescription className="text-zinc-400">
                        Trainer ID #{selectedTrainer.trainer_ID} •{" "}
                        {selectedTrainer.trainer_type}
                      </CardDescription>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSelectedTrainer(null)}
                    className="text-zinc-400 hover:text-white hover:bg-zinc-800"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-5 text-sm">
                  <div>
                    <span className="text-xs uppercase tracking-wider text-zinc-400 block mb-1">
                      Contact Number
                    </span>
                    <span className="font-medium flex items-center gap-1.5 text-white">
                      <Phone className="w-3.5 h-3.5 text-zinc-400" />
                      {selectedTrainer.contact_num}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-wider text-zinc-400 block mb-1">
                      Contract Start
                    </span>
                    <span className="font-medium text-white">
                      {formatDate(selectedTrainer.Start_Date)}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-wider text-zinc-400 block mb-1">
                      Contract End
                    </span>
                    <span className="font-medium text-white">
                      {formatDate(selectedTrainer.End_Date)}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-wider text-zinc-400 block mb-1">
                      Status
                    </span>
                    {isContractActive(selectedTrainer.End_Date) ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        Expired
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Trainers Table */}
            <Card className="bg-zinc-900/75 border-zinc-800 text-zinc-100 shadow-lg">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-800 pb-5">
                <div>
                  <CardTitle className="text-lg text-white">
                    Trainer Directory
                  </CardTitle>
                  <CardDescription className="text-zinc-400">
                    Showing {filteredTrainers.length} of {trainers.length}{" "}
                    trainers
                  </CardDescription>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <Input
                    placeholder="Search trainer name, role, ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-500 rounded-xl"
                  />
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-zinc-800 bg-zinc-950/60 hover:bg-zinc-950/60">
                        <TableHead className="w-20 pl-6 text-zinc-400">
                          ID
                        </TableHead>
                        <TableHead className="text-zinc-400">Trainer</TableHead>
                        <TableHead className="text-zinc-400">
                          Specialty
                        </TableHead>
                        <TableHead className="text-zinc-400">Contact</TableHead>
                        <TableHead className="text-zinc-400">
                          Contract Period
                        </TableHead>
                        <TableHead className="text-zinc-400">Status</TableHead>
                        <TableHead className="text-right pr-6 text-zinc-400">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        <TableRow className="border-zinc-800">
                          <TableCell
                            colSpan={7}
                            className="h-32 text-center text-zinc-400"
                          >
                            <div className="flex items-center justify-center gap-2">
                              <RefreshCw className="w-4 h-4 animate-spin" />
                              Loading trainers...
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : filteredTrainers.length === 0 ? (
                        <TableRow className="border-zinc-800">
                          <TableCell
                            colSpan={7}
                            className="h-36 text-center text-zinc-400"
                          >
                            {searchQuery
                              ? `No trainers matching "${searchQuery}".`
                              : 'No trainers registered yet. Click "Add Trainer" to get started.'}
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredTrainers.map((trainer) => {
                          const active = isContractActive(trainer.End_Date);
                          const photo = trainerPhotos[trainer.trainer_ID];
                          return (
                            <TableRow
                              key={trainer.trainer_ID}
                              className="border-zinc-800/80 transition-colors hover:bg-zinc-800/40"
                            >
                              <TableCell className="font-mono text-xs text-zinc-400 pl-6">
                                #{trainer.trainer_ID}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  {photo ? (
                                    <img
                                      src={photo}
                                      alt={trainer.trainer_name}
                                      className="h-9 w-9 rounded-full object-cover border border-white/15 shrink-0"
                                    />
                                  ) : (
                                    <div className="h-9 w-9 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-xs font-semibold text-white shrink-0">
                                      {getInitials(trainer.trainer_name)}
                                    </div>
                                  )}
                                  <span className="font-medium text-white">
                                    {trainer.trainer_name}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-zinc-800 text-zinc-200 border border-zinc-700/80">
                                  {trainer.trainer_type}
                                </span>
                              </TableCell>
                              <TableCell className="text-sm text-zinc-300">
                                {trainer.contact_num}
                              </TableCell>
                              <TableCell className="text-xs text-zinc-300">
                                <div>{formatDate(trainer.Start_Date)}</div>
                                <div className="text-[11px] text-zinc-500">
                                  to {formatDate(trainer.End_Date)}
                                </div>
                              </TableCell>
                              <TableCell>
                                {active ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                    Active
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/25">
                                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                                    Expired
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className="text-right pr-6">
                                <div className="flex justify-end gap-1.5">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title="View Details"
                                    onClick={() =>
                                      handleViewTrainer(trainer.trainer_ID)
                                    }
                                    className="h-8 w-8 text-zinc-400 hover:text-white hover:bg-zinc-800"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title="Edit Trainer"
                                    onClick={() => openEditTrainerForm(trainer)}
                                    className="h-8 w-8 text-zinc-400 hover:text-sky-400 hover:bg-zinc-800"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title="Delete Trainer"
                                    onClick={() =>
                                      handleDeleteTrainer(trainer.trainer_ID)
                                    }
                                    className="h-8 w-8 text-zinc-400 hover:text-red-400 hover:bg-zinc-800"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* ==================== TRAINEES (MEMBERS) TAB ==================== */}
        {activeTab === "members" && (
          <>
            {/* Trainee Create / Edit Form */}
            {isMemberFormOpen && (
              <Card className="bg-zinc-900 border-zinc-800 text-zinc-100 shadow-xl overflow-hidden">
                <CardHeader className="bg-zinc-950/60 border-b border-zinc-800 flex flex-row items-center justify-between py-4">
                  <div>
                    <CardTitle className="text-lg text-white">
                      {editingMemberId !== null
                        ? `Edit Trainee Profile (#${editingMemberId})`
                        : "Register New Trainee"}
                    </CardTitle>
                    <CardDescription className="text-zinc-400">
                      Attach a photo, select a membership tier, and choose an
                      assigned coach &amp; specialty role.
                    </CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={closeMemberForm}
                    className="text-zinc-400 hover:text-white hover:bg-zinc-800"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="pt-6">
                  <form onSubmit={handleMemberSubmit} className="space-y-6">
                    {/* Trainee Profile Photo Upload Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-zinc-950/80 border border-zinc-800">
                      <div className="relative h-16 w-16 rounded-full bg-zinc-800 border border-zinc-700 overflow-hidden flex items-center justify-center shrink-0">
                        {memberPhotoDraft ? (
                          <img
                            src={memberPhotoDraft}
                            alt="Trainee preview"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Camera className="w-6 h-6 text-zinc-400" />
                        )}
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <Label
                          htmlFor="member_photo"
                          className="text-zinc-200 font-medium block"
                        >
                          Trainee Profile Photo{" "}
                          <span className="text-zinc-500 font-normal">
                            (Optional)
                          </span>
                        </Label>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Input
                            id="member_photo"
                            type="file"
                            accept="image/*"
                            onChange={handleMemberPhotoUpload}
                            className="max-w-xs bg-zinc-900 border-zinc-700 text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-1 file:text-xs file:font-semibold file:text-zinc-950 hover:file:bg-zinc-200 cursor-pointer h-9"
                          />
                          {memberPhotoDraft && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setMemberPhotoDraft("")}
                              className="text-xs text-red-400 hover:text-red-300 hover:bg-red-950/40"
                            >
                              Remove Photo
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="member_ID" className="text-zinc-300">
                          Trainee / Member ID
                        </Label>
                        <Input
                          id="member_ID"
                          type="number"
                          placeholder="e.g. 201"
                          value={memberId}
                          onChange={(e) => setMemberId(e.target.value)}
                          disabled={editingMemberId !== null}
                          className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 rounded-xl h-10"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="First_Name" className="text-zinc-300">
                          First Name
                        </Label>
                        <Input
                          id="First_Name"
                          placeholder="e.g. Juan"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 rounded-xl h-10"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="Last_Name" className="text-zinc-300">
                          Last Name
                        </Label>
                        <Input
                          id="Last_Name"
                          placeholder="e.g. Dela Cruz"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 rounded-xl h-10"
                          required
                        />
                      </div>

                      {/* Membership Type Dropdown */}
                      <div className="space-y-2">
                        <Label
                          htmlFor="membership_type"
                          className="text-zinc-300"
                        >
                          Membership Type
                        </Label>
                        <select
                          id="membership_type"
                          value={membershipType}
                          onChange={(e) => setMembershipType(e.target.value)}
                          required
                          className="flex h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1 text-sm text-white shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-600"
                        >
                          {MEMBERSHIP_TYPES.map((tier) => (
                            <option key={tier} value={tier}>
                              {tier}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-2">
                        <Label
                          htmlFor="Contact_Number"
                          className="text-zinc-300"
                        >
                          Contact Number{" "}
                          <span className="text-zinc-500 font-normal">
                            (Optional)
                          </span>
                        </Label>
                        <Input
                          id="Contact_Number"
                          placeholder="e.g. 0917 123 4567"
                          value={memberContact}
                          onChange={(e) => setMemberContact(e.target.value)}
                          className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 rounded-xl h-10"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="Email" className="text-zinc-300">
                          Email Address{" "}
                          <span className="text-zinc-500 font-normal">
                            (Optional)
                          </span>
                        </Label>
                        <Input
                          id="Email"
                          type="email"
                          placeholder="e.g. juan.delacruz@email.com"
                          value={memberEmail}
                          onChange={(e) => setMemberEmail(e.target.value)}
                          className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 rounded-xl h-10"
                        />
                      </div>

                      {/* Choose Coach & Specialty Role Dropdown */}
                      <div className="space-y-2 md:col-span-3">
                        <Label
                          htmlFor="assigned_trainer"
                          className="text-zinc-300"
                        >
                          Choose Coach &amp; Role
                        </Label>
                        <select
                          id="assigned_trainer"
                          value={assignedTrainerId}
                          onChange={(e) => setAssignedTrainerId(e.target.value)}
                          className="flex h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1 text-sm text-white shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-600"
                        >
                          <option value="">
                            -- No Coach Assigned Yet --
                          </option>
                          {trainers.map((t) => {
                            const active = isContractActive(t.End_Date);
                            return (
                              <option
                                key={t.trainer_ID}
                                value={String(t.trainer_ID)}
                              >
                                {t.trainer_name} — {t.trainer_type} (#
                                {t.trainer_ID}) [{active ? "Active" : "Expired"}]
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </div>

                    {/* Selected Coach Preview Card */}
                    {previewSelectedCoach && (
                      <div className="p-4 rounded-xl bg-zinc-950/90 border border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-3">
                          {trainerPhotos[previewSelectedCoach.trainer_ID] ? (
                            <img
                              src={
                                trainerPhotos[previewSelectedCoach.trainer_ID]
                              }
                              alt={previewSelectedCoach.trainer_name}
                              className="h-11 w-11 rounded-full object-cover border border-white/20 shrink-0"
                            />
                          ) : (
                            <div className="h-11 w-11 rounded-full bg-white text-zinc-950 flex items-center justify-center font-bold text-sm shrink-0">
                              {getInitials(previewSelectedCoach.trainer_name)}
                            </div>
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-white">
                                {previewSelectedCoach.trainer_name}
                              </span>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-sky-500/15 text-sky-300 border border-sky-500/30">
                                <Award className="w-3 h-3" />
                                {previewSelectedCoach.trainer_type}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-400 mt-0.5">
                              Coach ID #{previewSelectedCoach.trainer_ID} •
                              Contact: {previewSelectedCoach.contact_num} •
                              Contract until{" "}
                              {formatDate(previewSelectedCoach.End_Date)}
                            </p>
                          </div>
                        </div>
                        <div>
                          {isContractActive(previewSelectedCoach.End_Date) ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Available / Active Coach
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/25">
                              Contract Expired
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-2.5 pt-3 border-t border-zinc-800">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={closeMemberForm}
                        className="bg-transparent border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white rounded-xl"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={submitting}
                        className="bg-white hover:bg-zinc-200 text-zinc-950 font-semibold rounded-xl"
                      >
                        {submitting
                          ? "Saving..."
                          : editingMemberId !== null
                          ? "Save Changes"
                          : "Save Trainee"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            {/* Trainee Detail Card */}
            {selectedMember && (
              <Card className="bg-zinc-900 border-zinc-800 text-zinc-100 shadow-xl overflow-hidden">
                <CardHeader className="bg-zinc-950/60 border-b border-zinc-800 flex flex-row items-center justify-between py-4">
                  <div className="flex items-center gap-3.5">
                    {memberPhotos[selectedMember.member_ID] ? (
                      <img
                        src={memberPhotos[selectedMember.member_ID]}
                        alt={`${selectedMember.First_Name} ${selectedMember.Last_Name}`}
                        className="h-12 w-12 rounded-full object-cover border border-sky-400/40"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-sky-400 text-zinc-950 flex items-center justify-center font-bold text-sm">
                        {getInitials(
                          `${selectedMember.First_Name} ${selectedMember.Last_Name}`
                        )}
                      </div>
                    )}
                    <div>
                      <CardTitle className="text-lg text-white">
                        {selectedMember.First_Name} {selectedMember.Last_Name}
                      </CardTitle>
                      <CardDescription className="text-zinc-400">
                        Trainee ID #{selectedMember.member_ID}
                      </CardDescription>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSelectedMember(null)}
                    className="text-zinc-400 hover:text-white hover:bg-zinc-800"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 py-5 text-sm">
                  <div>
                    <span className="text-xs uppercase tracking-wider text-zinc-400 block mb-1">
                      Membership Type
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${getMembershipBadgeStyle(
                        membershipTiers[selectedMember.member_ID]
                      )}`}
                    >
                      <Crown className="w-3 h-3" />
                      {membershipTiers[selectedMember.member_ID] ||
                        "Standard Monthly"}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-wider text-zinc-400 block mb-1">
                      Contact Number
                    </span>
                    <span className="font-medium flex items-center gap-1.5 text-white">
                      <Phone className="w-3.5 h-3.5 text-zinc-400" />
                      {selectedMember.Contact_Number || "Not provided"}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-wider text-zinc-400 block mb-1">
                      Email Address
                    </span>
                    <span className="font-medium flex items-center gap-1.5 text-white">
                      <Mail className="w-3.5 h-3.5 text-zinc-400" />
                      {selectedMember.Email || "Not provided"}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-wider text-zinc-400 block mb-1">
                      Assigned Coach &amp; Role
                    </span>
                    {(() => {
                      const coach = getAssignedTrainer(selectedMember);
                      return coach ? (
                        <div>
                          <span className="font-semibold text-white block">
                            {coach.trainer_name}
                          </span>
                          <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-md text-xs font-medium bg-sky-500/15 text-sky-300 border border-sky-500/30">
                            {coach.trainer_type}
                          </span>
                        </div>
                      ) : (
                        <span className="text-zinc-500">Unassigned</span>
                      );
                    })()}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Trainees Table */}
            <Card className="bg-zinc-900/75 border-zinc-800 text-zinc-100 shadow-lg">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-800 pb-5">
                <div>
                  <CardTitle className="text-lg text-white">
                    Trainee Directory
                  </CardTitle>
                  <CardDescription className="text-zinc-400">
                    Showing {filteredMembers.length} of {members.length}{" "}
                    registered trainees
                  </CardDescription>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <Input
                    placeholder="Search trainee, tier, or coach..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-500 rounded-xl"
                  />
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-zinc-800 bg-zinc-950/60 hover:bg-zinc-950/60">
                        <TableHead className="w-20 pl-6 text-zinc-400">
                          ID
                        </TableHead>
                        <TableHead className="text-zinc-400">Trainee</TableHead>
                        <TableHead className="text-zinc-400">
                          Membership Type
                        </TableHead>
                        <TableHead className="text-zinc-400">
                          Assigned Coach &amp; Role
                        </TableHead>
                        <TableHead className="text-zinc-400">Contact</TableHead>
                        <TableHead className="text-right pr-6 text-zinc-400">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        <TableRow className="border-zinc-800">
                          <TableCell
                            colSpan={6}
                            className="h-32 text-center text-zinc-400"
                          >
                            <div className="flex items-center justify-center gap-2">
                              <RefreshCw className="w-4 h-4 animate-spin" />
                              Loading trainees...
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : filteredMembers.length === 0 ? (
                        <TableRow className="border-zinc-800">
                          <TableCell
                            colSpan={6}
                            className="h-36 text-center text-zinc-400"
                          >
                            {searchQuery
                              ? `No trainees matching "${searchQuery}".`
                              : 'No trainees registered yet. Click "Add Trainee" to get started.'}
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredMembers.map((member) => {
                          const fullName = `${member.First_Name} ${member.Last_Name}`;
                          const assignedCoach = getAssignedTrainer(member);
                          const tier =
                            membershipTiers[member.member_ID] ||
                            "Standard Monthly";
                          const photo = memberPhotos[member.member_ID];
                          return (
                            <TableRow
                              key={member.member_ID}
                              className="border-zinc-800/80 transition-colors hover:bg-zinc-800/40"
                            >
                              <TableCell className="font-mono text-xs text-zinc-400 pl-6">
                                #{member.member_ID}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  {photo ? (
                                    <img
                                      src={photo}
                                      alt={fullName}
                                      className="h-9 w-9 rounded-full object-cover border border-sky-400/30 shrink-0"
                                    />
                                  ) : (
                                    <div className="h-9 w-9 rounded-full bg-sky-500/15 border border-sky-500/25 flex items-center justify-center text-xs font-semibold text-sky-300 shrink-0">
                                      {getInitials(fullName)}
                                    </div>
                                  )}
                                  <div>
                                    <span className="font-medium text-white block">
                                      {fullName}
                                    </span>
                                    {member.Email && (
                                      <span className="text-xs text-zinc-500">
                                        {member.Email}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${getMembershipBadgeStyle(
                                    tier
                                  )}`}
                                >
                                  <Crown className="w-3 h-3" />
                                  {tier}
                                </span>
                              </TableCell>
                              <TableCell>
                                {assignedCoach ? (
                                  <div className="flex flex-col">
                                    <span className="text-sm font-medium text-white">
                                      {assignedCoach.trainer_name}
                                    </span>
                                    <span className="inline-flex items-center w-fit mt-0.5 px-2 py-0.2 rounded text-[11px] font-medium bg-zinc-800 text-sky-300 border border-zinc-700/80">
                                      {assignedCoach.trainer_type}
                                    </span>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openEditMemberForm(member)}
                                    className="text-xs text-zinc-500 hover:text-sky-400 underline underline-offset-4 transition-colors"
                                  >
                                    + Assign Coach
                                  </button>
                                )}
                              </TableCell>
                              <TableCell className="text-sm text-zinc-300">
                                {member.Contact_Number || (
                                  <span className="text-zinc-600">—</span>
                                )}
                              </TableCell>
                              <TableCell className="text-right pr-6">
                                <div className="flex justify-end gap-1.5">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title="View Details"
                                    onClick={() =>
                                      handleViewMember(member.member_ID)
                                    }
                                    className="h-8 w-8 text-zinc-400 hover:text-white hover:bg-zinc-800"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title="Edit / Assign Coach"
                                    onClick={() => openEditMemberForm(member)}
                                    className="h-8 w-8 text-zinc-400 hover:text-sky-400 hover:bg-zinc-800"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title="Delete Trainee"
                                    onClick={() =>
                                      handleDeleteMember(member.member_ID)
                                    }
                                    className="h-8 w-8 text-zinc-400 hover:text-red-400 hover:bg-zinc-800"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}