import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Briefcase,
  Building2,
  ShieldCheck,
  Lock,
  Unlock,
  Users,
  MapPin,
  Layers,
  FileText,
  Megaphone,
  MessageSquare,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  Plus,
  Edit3,
  Trash2,
  Eye,
  Download,
  Key,
  Globe,
  Settings,
  History,
  CreditCard,
  UserPlus,
  Copy,
  ExternalLink,
  Sparkles,
  TrendingUp,
  Clock,
  Send,
  Upload,
  Check,
  ChevronRight,
  Shield,
  Phone,
  Mail,
  Zap,
  Sliders
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface OrganizationWorkspacePanelProps {
  profile: any;
  onAskHaki?: (query: string) => void;
  onNavigateTab?: (tab: string) => void;
  onOpenClaimModal?: () => void;
}

export function OrganizationWorkspacePanel({
  profile,
  onAskHaki,
  onNavigateTab,
  onOpenClaimModal
}: OrganizationWorkspacePanelProps) {
  const { toast } = useToast();

  const orgName = profile?.name || "Muthokonjo Paints & Cement";
  const orgVerified = profile?.verified ?? true;

  // Mode: Simulated Staff Workspace vs Guest / Unclaimed View
  const [isStaffAccess, setIsStaffAccess] = useState<boolean>(true);
  const [activeSubTab, setActiveSubTab] = useState<
    | "dashboard"
    | "profile"
    | "branches"
    | "catalog"
    | "documents text"
    | "notices"
    | "reviews"
    | "verification"
    | "team"
    | "integrations"
    | "billing"
    | "audit"
  >("dashboard");

  // Local Editable States for Demo / Interactive Workspace Management
  const [profileData, setProfileData] = useState({
    name: orgName,
    slogan: profile?.slogan || "Building Kenya with Superior Strength Cement & Premium Coatings",
    phone: profile?.phone || "+254 722 123 456",
    email: profile?.email || "info@muthokonjo.co.ke",
    website: profile?.website || "https://muthokonjo.co.ke",
    hours: "Mon - Sat: 8:00 AM - 5:00 PM",
    description: profile?.overview?.description || "Leading Kenyan manufacturer of Pozzolana Cement, architectural paints, and waterproofing solutions."
  });

  const [branches, setBranches] = useState([
    { id: 1, name: "Headquarters & Factory Complex", city: "Nairobi", status: "Active", phone: "+254 722 123 456", manager: "Eng. Samuel Kariuki" },
    { id: 2, name: "Donholm Commercial Depot", city: "Nairobi", status: "Active", phone: "+254 722 123 457", manager: "Mary Wanjiku" },
    { id: 3, name: "Ruiru Industrial Depot", city: "Kiambu", status: "Active", phone: "+254 722 123 458", manager: "Peter Ochieng" },
    { id: 4, name: "Mombasa Regional Depot", city: "Mombasa", status: "Active", phone: "+254 722 123 459", manager: "Hassan Ali" }
  ]);

  const [teamMembers, setTeamMembers] = useState([
    { id: 1, name: "Eng. Samuel Kariuki", email: "s.kariuki@muthokonjo.co.ke", role: "Owner / Director", badge: "Owner", active: true },
    { id: 2, name: "Faith Nduta", email: "f.nduta@muthokonjo.co.ke", role: "Quality Assurance Manager", badge: "Administrator", active: true },
    { id: 3, name: "David Omondi", email: "d.omondi@muthokonjo.co.ke", role: "Regional Sales Lead", badge: "Manager", active: true },
    { id: 4, name: "Grace Kiprop", email: "g.kiprop@muthokonjo.co.ke", role: "Compliance Officer", badge: "Editor", active: true }
  ]);

  const [notices, setNotices] = useState([
    { id: 1, title: "Q1 2026 Factory Direct Bulk Cement Discount Scheme", status: "Published", date: "Jan 15, 2026", reads: "3,420" },
    { id: 2, title: "KEBS Diamond Mark 2026 Quality Audit Re-Certification", status: "Published", date: "Jan 02, 2026", reads: "1,890" },
    { id: 3, title: "Easter Holiday Operating Hours & Factory Maintenance Notice", status: "Scheduled", date: "Mar 20, 2026", reads: "0" }
  ]);

  const [newInviteEmail, setNewInviteEmail] = useState("");
  const [newInviteRole, setNewInviteRole] = useState("Manager");

  const [apiKey, setApiKey] = useState("hk_live_muthokonjo_9f8a7e6d5c4b3a2f1e0d");
  const [showApiKey, setShowApiKey] = useState(false);

  // Handlers
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: "Organization Profile Updated",
      description: "Changes to your organization profile have been saved to the HAKI Knowledge Graph."
    });
  };

  const handleAddBranch = () => {
    const newId = branches.length + 1;
    const newBranch = {
      id: newId,
      name: `New Regional Outlet #${newId}`,
      city: "Nakuru",
      status: "Active",
      phone: "+254 722 999 00" + newId,
      manager: "Assigned Depot Lead"
    };
    setBranches([...branches, newBranch]);
    toast({
      title: "Branch Outlet Added",
      description: `${newBranch.name} added to branch network.`
    });
  };

  const handleInviteMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInviteEmail) return;

    const newMember = {
      id: teamMembers.length + 1,
      name: newInviteEmail.split("@")[0],
      email: newInviteEmail,
      role: newInviteRole,
      badge: newInviteRole,
      active: true
    };
    setTeamMembers([...teamMembers, newMember]);
    setNewInviteEmail("");
    toast({
      title: "Invitation Sent",
      description: `Access invitation sent to ${newInviteEmail} with ${newInviteRole} privileges.`
    });
  };

  const handleGenerateNewApiKey = () => {
    const randomHex = Math.random().toString(36).substring(2, 12);
    const newKey = `hk_live_${orgName.toLowerCase().replace(/[^a-z0-9]/g, "")}_${randomHex}`;
    setApiKey(newKey);
    toast({
      title: "New API Secret Key Generated",
      description: "Previous API key invalidated. Copy your new secret key."
    });
  };

  if (!isStaffAccess) {
    return (
      <Card className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-5 shadow-xs">
        <div className="w-16 h-16 rounded-full bg-slate-900 text-white flex items-center justify-center mx-auto shadow-md">
          <Lock className="w-8 h-8" />
        </div>

        <div className="space-y-2 max-w-md mx-auto">
          <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-xs font-bold px-3 py-1 rounded-full">
            Restricted Access
          </Badge>
          <h3 className="text-xl font-black text-slate-900 font-display">
            Secure Organization Workspace
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            This workspace is reserved for authorized executives and staff of <strong className="text-slate-900">{orgName}</strong> to manage locations, products, statutory certificates, team roles, and public inquiries.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            onClick={() => setIsStaffAccess(true)}
            className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-10 px-6 rounded-2xl gap-2 w-full sm:w-auto"
          >
            <Unlock className="w-4 h-4 text-emerald-400" />
            Enter Verified Staff Demo View
          </Button>

          <Button
            variant="outline"
            onClick={onOpenClaimModal}
            className="border-slate-200 font-bold text-xs h-10 px-6 rounded-2xl gap-2 w-full sm:w-auto text-slate-800 hover:bg-slate-50"
          >
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            Claim or Verify Official Ownership
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">

      {/* WORKSPACE HEADER BAR */}
      <Card className="rounded-3xl border border-slate-200 bg-slate-900 text-white p-6 shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-blue-600/30 text-blue-400 border border-blue-500/30 shrink-0">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-white font-display tracking-tight">
                  {orgName} Workspace
                </h2>
                <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                  Verified Owner Access
                </Badge>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Central management portal for organization profile, products, branches, knowledge documents, and governance.
              </p>
            </div>
          </div>

          {/* Quick Controls */}
          <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsStaffAccess(false)}
              className="bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 text-xs font-bold h-9 rounded-xl gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" /> Lock View
            </Button>

            <Button
              size="sm"
              onClick={() => onNavigateTab && onNavigateTab("overview")}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold h-9 rounded-xl gap-1.5 px-4"
            >
              <Globe className="w-3.5 h-3.5" /> View Public Profile
            </Button>
          </div>
        </div>
      </Card>

      {/* WORKSPACE SUB-NAVIGATION TABS */}
      <div className="bg-white rounded-3xl border border-slate-200 p-2 shadow-xs overflow-x-auto scrollbar-none flex items-center gap-1">
        {[
          { id: "dashboard", label: "Executive Dashboard", icon: BarChart3 },
          { id: "profile", label: "Organization Profile", icon: Building2 },
          { id: "branches", label: "Branches & Network", icon: MapPin },
          { id: "catalog", label: "Products & Services", icon: Layers },
          { id: "documents text", label: "Document Library", icon: FileText },
          { id: "notices", label: "Notices & Gazette", icon: Megaphone },
          { id: "reviews", label: "Reviews & Feedback", icon: MessageSquare },
          { id: "verification", label: "Verification Centre", icon: ShieldCheck },
          { id: "team", label: "Team & Roles", icon: Users },
          { id: "integrations", label: "APIs & Webhooks", icon: Key },
          { id: "billing", label: "Billing & Plan", icon: CreditCard },
          { id: "audit", label: "Audit & Governance", icon: History }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={cn(
                "px-3.5 py-2 rounded-2xl text-xs font-bold transition-all shrink-0 flex items-center gap-2",
                isActive
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Icon className={cn("w-3.5 h-3.5", isActive ? "text-blue-400" : "text-slate-500")} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: EXECUTIVE DASHBOARD */}
      {activeSubTab === "dashboard" && (
        <div className="space-y-6">
          {/* Executive KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="rounded-3xl border border-slate-200 p-5 bg-white space-y-1">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Intelligence Score</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-slate-900 font-display">94</span>
                <span className="text-xs text-slate-400 font-bold">/ 100</span>
              </div>
              <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> Top 5% Tier 1 Business
              </span>
            </Card>

            <Card className="rounded-3xl border border-slate-200 p-5 bg-white space-y-1">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Trust Score</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-emerald-600 font-display">92</span>
                <span className="text-xs text-slate-400 font-bold">/ 100</span>
              </div>
              <span className="text-[10px] font-bold text-slate-500">Statutory Audited</span>
            </Card>

            <Card className="rounded-3xl border border-slate-200 p-5 bg-white space-y-1">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Profile Health</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-blue-600 font-display">96%</span>
              </div>
              <span className="text-[10px] font-bold text-emerald-600">All Modules Complete</span>
            </Card>

            <Card className="rounded-3xl border border-slate-200 p-5 bg-white space-y-1">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Active Depots</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-slate-900 font-display">{branches.length}</span>
              </div>
              <span className="text-[10px] font-bold text-slate-500">Verified Network</span>
            </Card>
          </div>

          {/* Action Items & Quick Operations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-black text-slate-900">Outstanding Management Actions</h3>
                </div>
                <Badge className="bg-amber-50 text-amber-800 border-amber-200 text-[10px]">2 Pending</Badge>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200/80 flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900">Annual KEBS Quality Permit Renewal Due</p>
                    <p className="text-[10px] text-slate-500">Submit 2026 laboratory testing certification for Pozzolana Cement.</p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setActiveSubTab("verification")}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] h-7 px-3 rounded-xl shrink-0"
                  >
                    Upload Proof
                  </Button>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900">2 Unanswered Citizen Experience Reviews</p>
                    <p className="text-[10px] text-slate-500">Donholm depot color tinting feedback requires official response.</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveSubTab("reviews")}
                    className="border-slate-200 font-bold text-[10px] h-7 px-3 rounded-xl shrink-0 text-slate-800 hover:bg-slate-100"
                  >
                    Respond
                  </Button>
                </div>
              </div>
            </Card>

            <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-blue-600" />
                  <h3 className="text-sm font-black text-slate-900">Quick Workspace Shortcuts</h3>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => setActiveSubTab("catalog")}
                  className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-left space-y-1 transition-colors"
                >
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span className="text-xs font-black text-slate-900 block">Manage Offerings</span>
                  <span className="text-[10px] text-slate-500 block">Edit prices & specs</span>
                </button>

                <button
                  onClick={() => setActiveSubTab("notices")}
                  className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-left space-y-1 transition-colors"
                >
                  <Megaphone className="w-4 h-4 text-purple-600" />
                  <span className="text-xs font-black text-slate-900 block">Publish Notice</span>
                  <span className="text-[10px] text-slate-500 block">Gazette & tenders</span>
                </button>

                <button
                  onClick={() => setActiveSubTab("branches")}
                  className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-left space-y-1 transition-colors"
                >
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-black text-slate-900 block">Add New Depot</span>
                  <span className="text-[10px] text-slate-500 block">Update branch network</span>
                </button>

                <button
                  onClick={() => setActiveSubTab("team")}
                  className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-left space-y-1 transition-colors"
                >
                  <Users className="w-4 h-4 text-amber-600" />
                  <span className="text-xs font-black text-slate-900 block">Invite Staff</span>
                  <span className="text-[10px] text-slate-500 block">Manage permissions</span>
                </button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ORGANIZATION PROFILE EDIT */}
      {activeSubTab === "profile" && (
        <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900">Organization Identity & Details</h3>
              <p className="text-xs text-slate-500">Update verified public details displayed across HAKI Navigator.</p>
            </div>
            <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-xs">Verified Record</Badge>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Organization Name</label>
                <Input
                  value={profileData.name}
                  onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                  className="h-10 rounded-2xl text-xs bg-slate-50 border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Official Slogan</label>
                <Input
                  value={profileData.slogan}
                  onChange={(e) => setProfileData({ ...profileData, slogan: e.target.value })}
                  className="h-10 rounded-2xl text-xs bg-slate-50 border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Official Email</label>
                <Input
                  value={profileData.email}
                  onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                  className="h-10 rounded-2xl text-xs bg-slate-50 border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Customer Helpline Phone</label>
                <Input
                  value={profileData.phone}
                  onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                  className="h-10 rounded-2xl text-xs bg-slate-50 border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Website URL</label>
                <Input
                  value={profileData.website}
                  onChange={(e) => setProfileData({ ...profileData, website: e.target.value })}
                  className="h-10 rounded-2xl text-xs bg-slate-50 border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">General Hours</label>
                <Input
                  value={profileData.hours}
                  onChange={(e) => setProfileData({ ...profileData, hours: e.target.value })}
                  className="h-10 rounded-2xl text-xs bg-slate-50 border-slate-200"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Executive Overview & Mandate</label>
              <textarea
                rows={3}
                value={profileData.description}
                onChange={(e) => setProfileData({ ...profileData, description: e.target.value })}
                className="w-full p-3 rounded-2xl text-xs bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-10 px-6 rounded-2xl gap-1.5">
                <Check className="w-4 h-4" /> Save Profile Changes
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* SUB-TAB 3: BRANCH & DEPOT NETWORK */}
      {activeSubTab === "branches" && (
        <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900">Regional Branch & Depot Network</h3>
              <p className="text-xs text-slate-500">Manage physical depots, loading bays, and factory outlets.</p>
            </div>
            <Button
              size="sm"
              onClick={handleAddBranch}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-9 rounded-xl gap-1.5 px-3.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add New Branch
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {branches.map((b) => (
              <div key={b.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-xs font-black text-slate-900">{b.name}</h4>
                    <span className="text-[10px] text-slate-500">{b.city} Region</span>
                  </div>
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[9px] font-bold">
                    {b.status}
                  </Badge>
                </div>
                <div className="text-[11px] text-slate-600 space-y-0.5 pt-1">
                  <p><strong>Manager:</strong> {b.manager}</p>
                  <p><strong>Phone:</strong> {b.phone}</p>
                </div>
                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200/60">
                  <Button size="sm" variant="outline" className="h-7 text-[10px] font-bold rounded-lg gap-1 border-slate-200">
                    <Edit3 className="w-3 h-3 text-slate-600" /> Edit
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* SUB-TAB 4: CATALOG & OFFERINGS */}
      {activeSubTab === "catalog" && (
        <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900">Products & Services Management</h3>
              <p className="text-xs text-slate-500">Edit offerings, prices, and linked technical specifications.</p>
            </div>
            <Button
              size="sm"
              onClick={() => onNavigateTab && onNavigateTab("services")}
              className="bg-slate-900 text-white font-bold text-xs h-9 rounded-xl gap-1.5"
            >
              <Layers className="w-3.5 h-3.5" /> View Public Catalogue
            </Button>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Every product in your catalogue is linked to statutory standards (KEBS) and technical spec sheets. You can update pricing or toggle availability directly.
          </p>
        </Card>
      )}

      {/* SUB-TAB 5: DOCUMENT LIBRARY */}
      {activeSubTab === "documents text" && (
        <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900">Knowledge Asset & Document Library</h3>
              <p className="text-xs text-slate-500">Upload new revisions of technical data sheets, SDS, and certificates.</p>
            </div>
            <Button
              size="sm"
              onClick={() => toast({ title: "Upload Modal Opened", description: "Select document file to upload." })}
              className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs h-9 rounded-xl gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" /> Upload Document Asset
            </Button>
          </div>

          <p className="text-xs text-slate-600">
            Reuses the Section 10 Document Repository architecture. Uploaded assets receive automatic digital signatures and version tracking.
          </p>
        </Card>
      )}

      {/* SUB-TAB 6: NOTICES */}
      {activeSubTab === "notices" && (
        <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900">Official Notices & Gazette Publishing</h3>
              <p className="text-xs text-slate-500">Manage statutory announcements, holiday operating hours, and public tenders.</p>
            </div>
            <Button
              size="sm"
              onClick={() => toast({ title: "Draft Notice Created", description: "Opening editor for new notice." })}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs h-9 rounded-xl gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Create New Notice
            </Button>
          </div>

          <div className="space-y-3">
            {notices.map((n) => (
              <div key={n.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-black text-slate-900">{n.title}</h4>
                  <p className="text-[10px] text-slate-500">Published: {n.date} • Reads: {n.reads}</p>
                </div>
                <Badge className={cn(
                  "text-[9px] font-bold px-2 py-0.5 rounded-full",
                  n.status === "Published" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-purple-50 text-purple-800 border-purple-200"
                )}>
                  {n.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* SUB-TAB 7: REVIEWS */}
      {activeSubTab === "reviews" && (
        <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900">Citizen Experience & Reviews Desk</h3>
              <p className="text-xs text-slate-500">Respond to customer feedback and resolve service inquiries.</p>
            </div>
          </div>
          <p className="text-xs text-slate-600">
            Reuses the Section 13 Structured Experience Engine architecture. Responses posted here appear verified on the public profile.
          </p>
        </Card>
      )}

      {/* SUB-TAB 8: VERIFICATION CENTRE */}
      {activeSubTab === "verification" && (
        <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900 font-display">Verification & Governance Centre</h3>
              <p className="text-xs text-slate-500">Status of statutory permits, KEBS certificates, and digital signature keys.</p>
            </div>
            <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Tier 1 Verified
            </Badge>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-black text-emerald-950">KEBS Diamond Mark of Quality (Pozzolana Cement 32.5R)</p>
                <p className="text-[10px] text-emerald-800 font-mono">Permit No: KEBS/DMQ/2026/MUTH-89102 • Valid thru Dec 2028</p>
              </div>
              <Badge className="bg-emerald-600 text-white text-[9px] font-bold">Active & Verified</Badge>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-black text-blue-950">eCitizen Institutional Registration Sync</p>
                <p className="text-[10px] text-blue-800 font-mono">CR12 Reg No: CPR/2012/89201 • Synced 2 hours ago</p>
              </div>
              <Badge className="bg-blue-600 text-white text-[9px] font-bold">Synced</Badge>
            </div>
          </div>
        </Card>
      )}

      {/* SUB-TAB 9: TEAM & RBAC */}
      {activeSubTab === "team" && (
        <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900">Team Members & Role Permissions</h3>
              <p className="text-xs text-slate-500">Manage executive access, manager roles, and support staff privileges.</p>
            </div>
          </div>

          <form onSubmit={handleInviteMember} className="flex flex-col sm:flex-row items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <Input
              type="email"
              value={newInviteEmail}
              onChange={(e) => setNewInviteEmail(e.target.value)}
              placeholder="Enter team member email..."
              className="h-10 text-xs bg-white border-slate-200 rounded-xl"
            />
            <select
              value={newInviteRole}
              onChange={(e) => setNewInviteRole(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="Administrator">Administrator</option>
              <option value="Manager">Manager</option>
              <option value="Editor">Editor</option>
              <option value="Support">Support Staff</option>
              <option value="Viewer">Viewer (Read Only)</option>
            </select>
            <Button type="submit" className="bg-slate-900 text-white font-bold text-xs h-10 rounded-xl px-5 shrink-0 gap-1.5">
              <UserPlus className="w-3.5 h-3.5" /> Invite Staff
            </Button>
          </form>

          <div className="space-y-3">
            {teamMembers.map((m) => (
              <div key={m.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-black text-slate-900">{m.name}</h4>
                  <p className="text-[10px] text-slate-500">{m.email} • {m.role}</p>
                </div>
                <Badge className="bg-slate-200 text-slate-800 text-[10px] font-bold">
                  {m.badge}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* SUB-TAB 10: INTEGRATIONS & APIS */}
      {activeSubTab === "integrations" && (
        <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900">APIs, Webhooks & System Integrations</h3>
              <p className="text-xs text-slate-500">Connect your CRM, WhatsApp Business, or website to HAKI Knowledge Graph.</p>
            </div>
            <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs">Live API Mode</Badge>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">Organization API Secret Key</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleGenerateNewApiKey}
                className="h-7 text-[10px] font-bold text-amber-400 hover:text-amber-300 hover:bg-slate-800"
              >
                Regenerate Key
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Input
                type={showApiKey ? "text" : "password"}
                value={apiKey}
                readOnly
                className="h-9 text-xs font-mono bg-slate-950 border-slate-800 text-emerald-400"
              />
              <Button
                size="sm"
                onClick={() => setShowApiKey(!showApiKey)}
                className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs h-9 px-3 rounded-xl"
              >
                {showApiKey ? "Hide" : "Show"}
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(apiKey);
                  toast({ title: "API Key Copied", description: "API key copied to clipboard." });
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-9 px-3 rounded-xl gap-1"
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* SUB-TAB 11: BILLING */}
      {activeSubTab === "billing" && (
        <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900">Subscription & Statutory Billing</h3>
              <p className="text-xs text-slate-500">Manage plan tier, download tax invoices, and statutory audit statements.</p>
            </div>
            <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-xs font-bold">
              Tier 1 Enterprise Plan
            </Badge>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h4 className="text-xs font-black text-slate-900">HAKI Verified Enterprise Subscription</h4>
              <p className="text-[10px] text-slate-500">Includes unlimited depot listings, statutory verification badges, and priority AI indexing.</p>
            </div>
            <Button size="sm" variant="outline" className="h-8 rounded-xl text-xs font-bold border-slate-300">
              Manage Subscription
            </Button>
          </div>
        </Card>
      )}

      {/* SUB-TAB 12: AUDIT LOG */}
      {activeSubTab === "audit" && (
        <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900">Immutable Governance Audit Trail</h3>
              <p className="text-xs text-slate-500">Security audit log tracking all executive edits, logins, and published notices.</p>
            </div>
            <Badge className="bg-purple-50 text-purple-800 border-purple-200 text-xs">Cryptographically Signed</Badge>
          </div>

          <div className="space-y-2 font-mono text-[11px]">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="text-slate-800">[2026-08-01 11:42] Eng. Samuel Kariuki updated Product Specification for Pozzolana Cement</span>
              <span className="text-slate-400">ID #AUD-9021</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="text-slate-800">[2026-08-01 09:15] Faith Nduta published notice "KEBS Diamond Mark 2026 Audit Re-Certification"</span>
              <span className="text-slate-400">ID #AUD-9018</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="text-slate-800">[2026-07-28 16:04] Security Audit: API Key hk_live_muthokonjo... regenerated by Owner</span>
              <span className="text-slate-400">ID #AUD-8942</span>
            </div>
          </div>
        </Card>
      )}

    </div>
  );
}
