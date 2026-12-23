"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Folder,
  BookOpen,
  Library,
  Sparkles,
  BarChart3,
  Settings,
  CreditCard,
  HelpCircle,
  Menu,
  X,
  Search,
  Bell,
  Zap,
  MoreVertical,
  LogOut,
  ChevronRight,
  ChevronLeft,
  User,
  Plus,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "./logo";
import { Button } from "@/components/ui/button";
import { NewProjectDialog } from "@/components/projects/new-project-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useBreadcrumbStore } from "@/stores/breadcrumb-store";

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isMobileOpen, setIsMobileOpen] = React.useState(false);
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const breadcrumbLabels = useBreadcrumbStore((state) => state.labels);

  const mainNavItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Projects", href: "/dashboard/projects", icon: Folder },
    { name: "Source Library", href: "/dashboard/library", icon: BookOpen },
    { name: "Collections", href: "/dashboard/collections", icon: Library },
  ];

  const creationNavItems = [
    { name: "AI Studio", href: "/dashboard/studio", icon: Sparkles },
    { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  ];

  const bottomNavItems = [
    { name: "Settings", href: "/dashboard/settings", icon: Settings },
    { name: "Billing", href: "/dashboard/billing", icon: CreditCard },
    { name: "Help", href: "/dashboard/help", icon: HelpCircle },
  ];

  const userInitials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "AR";

  const renderNavLinks = (items: typeof mainNavItems) => {
    return items.map((item) => {
      const isActive =
        pathname === item.href ||
        (item.href !== "/dashboard" && pathname.startsWith(item.href));
      const Icon = item.icon;

      const linkContent = (
        <Link
          key={item.name}
          href={item.href}
          onClick={() => setIsMobileOpen(false)}
          className={cn(
            "flex items-center rounded-lg text-sm font-medium transition-all duration-150 group",
            isCollapsed ? "justify-center p-2.5" : "px-3.5 py-2.5 gap-3.5",
            isActive
              ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
              : "text-sidebar-foreground/80 hover:text-foreground hover:bg-sidebar-accent/50"
          )}
        >
          <Icon
            className={cn(
              "h-4.5 w-4.5 shrink-0 transition-colors",
              isActive
                ? "text-sidebar-accent-foreground"
                : "text-sidebar-foreground/50 group-hover:text-foreground/80"
            )}
          />
          {!isCollapsed && <span className="truncate">{item.name}</span>}
        </Link>
      );

      if (isCollapsed) {
        return (
          <Tooltip key={item.name} delayDuration={55}>
            <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
            <TooltipContent side="right" className="font-semibold text-xs font-sans">
              {item.name}
            </TooltipContent>
          </Tooltip>
        );
      }

      return linkContent;
    });
  };

  const getSegmentLabel = (seg: string) => {
    const mapping: Record<string, string> = {
      dashboard: "Dashboard",
      projects: "Projects",
      library: "Source Library",
      collections: "Collections",
      studio: "AI Studio",
      published: "Published",
      analytics: "Analytics",
      queue: "Queue",
      settings: "Settings",
      billing: "Billing",
      help: "Help",
    };
    return mapping[seg.toLowerCase()] || seg.charAt(0).toUpperCase() + seg.slice(1);
  };

  const renderBreadcrumbs = () => {
    const segments = pathname.split("/").filter(Boolean);
    const items: { name: string; href: string; isLoading?: boolean }[] = [{ name: "Home", href: "/dashboard" }];

    let currentPath = "";
    segments.forEach((seg, index) => {
      currentPath += `/${seg}`;
      if (seg.toLowerCase() !== "dashboard") {
        const mappedLabel = getSegmentLabel(seg);
        const customLabel = breadcrumbLabels[currentPath];
        // If the segment looks like a dynamic ID (not a known route word) and we
        // don't have a resolved label yet, mark it as loading
        const isKnownSegment = mappedLabel !== seg.charAt(0).toUpperCase() + seg.slice(1) ||
          ["dashboard","projects","library","collections","studio","published","analytics","queue","settings","billing","help"].includes(seg.toLowerCase());
        const isLoading = !customLabel && !isKnownSegment;
        items.push({
          name: customLabel ?? mappedLabel,
          href: currentPath,
          isLoading,
        });
      } else if (index === 0) {
        items.push({ name: "Dashboard", href: "/dashboard" });
      }
    });

    return (
      <nav className="hidden sm:flex items-center gap-1.5 text-xs sm:text-sm font-semibold select-none">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <React.Fragment key={idx}>
              {idx > 0 && <ChevronRight className="h-3 w-3 text-muted-foreground/60" />}
              {isLast ? (
                item.isLoading ? (
                  <span className="inline-block h-4 w-24 rounded bg-muted/60 animate-pulse" />
                ) : (
                  <span className="text-foreground font-bold">{item.name}</span>
                )
              ) : (
                <Link
                  href={item.href}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  {item.name}
                </Link>
              )}
            </React.Fragment>
          );
        })}
      </nav>
    );
  };

  const SidebarContent = () => (
    <div
      className={cn(
        "flex h-full flex-col justify-between select-none transition-all duration-300",
        isCollapsed ? "p-3 px-2 md:p-3 md:px-2" : "p-4 md:p-5"
      )}
    >
      {/* Top Section */}
      <div className="space-y-6">
        {/* Brand Logo Header and Toggle Button stacked/side-by-side */}
        <div
          className={cn(
            "flex items-center w-full",
            isCollapsed ? "flex-col gap-4 justify-center" : "justify-between px-1"
          )}
        >
          <Logo showText={!isCollapsed} size={28} className="gap-2.5" />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex h-7.5 w-7.5 hover:bg-sidebar-accent cursor-pointer shrink-0 text-sidebar-foreground/75 hover:text-foreground rounded-lg"
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        {/* Navigation Blocks */}
        <nav className="flex flex-col gap-5">
          {/* Main Nav Links */}
          <div className="flex flex-col gap-1">
            {renderNavLinks(mainNavItems)}
          </div>

          {/* Creation Group */}
          <div className="space-y-1.5">
            {!isCollapsed ? (
              <span className="px-3.5 text-[10px] font-bold tracking-wider text-muted-foreground/60 uppercase">
                Creation
              </span>
            ) : (
              <div className="border-t border-border/10 my-2 mx-2" />
            )}
            <div className="flex flex-col gap-1">
              {renderNavLinks(creationNavItems)}
            </div>
          </div>
        </nav>
      </div>

      {/* Bottom Section */}
      <div className="space-y-5">
        {/* Recreated Upgrade Plan Button - Simple and high-fidelity */}
        <div className={cn("w-full", isCollapsed ? "flex justify-center px-0" : "px-1")}>
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard/billing")}
            className={cn(
              "bg-primary/10 hover:bg-primary/15 text-primary border border-primary/20 hover:border-primary/30 font-bold text-xs rounded-lg cursor-pointer flex items-center transition-all duration-150 shadow-sm",
              isCollapsed ? "justify-center h-9 w-9 p-0" : "w-full justify-start px-4.5 py-3 h-11 gap-3"
            )}
            title={isCollapsed ? "Upgrade Plan" : undefined}
          >
            <Zap className={cn("fill-current shrink-0", isCollapsed ? "h-4.5 w-4.5" : "h-4 w-4")} />
            {!isCollapsed && <span>Upgrade Plan</span>}
          </Button>
        </div>

        {/* Footer Nav & Profile */}
        <div className="space-y-3.5">
          {/* Settings/Billing/Help */}
          <div className="flex flex-col gap-1 border-b border-border/10 pb-3">
            {renderNavLinks(bottomNavItems)}
          </div>

          {/* User profile dropdown block */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div
                className={cn(
                  "flex items-center justify-between rounded-lg hover:bg-sidebar-accent/50 cursor-pointer transition-colors group",
                  isCollapsed ? "p-1 justify-center" : "p-1.5"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar className="h-8 w-8 border border-border/20 shrink-0">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  {!isCollapsed && (
                    <div className="flex flex-col text-left min-w-0 leading-none">
                      <span className="text-xs font-semibold text-foreground truncate">
                        {user?.name || "Alex Rivera"}
                      </span>
                      <span className="text-[9px] text-muted-foreground font-medium mt-1 truncate">
                        PRO &bull; 850/1000 AI Cr...
                      </span>
                    </div>
                  )}
                </div>
                {!isCollapsed && (
                  <MoreVertical className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
                )}
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <div className="flex items-center gap-2.5 p-2">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col leading-none">
                  <span className="text-xs font-semibold text-foreground">
                    {user?.name || "Alex Rivera"}
                  </span>
                  <span className="text-[10px] text-muted-foreground truncate max-w-[150px] mt-0.5">
                    {user?.email || "alex@example.com"}
                  </span>
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings" className="cursor-pointer gap-2.5">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span>Profile Settings</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => logout()}
                className="text-destructive focus:text-destructive cursor-pointer gap-2.5"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );

  return (
    <TooltipProvider>
      <div className="relative flex h-screen w-screen overflow-hidden bg-background text-foreground">
        {/* ── Desktop Sidebar ────────────────────────────────── */}
        <aside
          className={cn(
            "hidden lg:flex flex-col bg-sidebar border-r border-sidebar-border shrink-0 z-20 transition-all duration-300 ease-in-out",
            isCollapsed ? "w-16" : "w-64"
          )}
        >
          <SidebarContent />
        </aside>

        {/* ── Mobile Sidebar Drawer Backdrop ─────────────────── */}
        {isMobileOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-all duration-300"
            onClick={() => setIsMobileOpen(false)}
          />
        )}

        {/* ── Mobile Sidebar Drawer ──────────────────────────── */}
        <aside
          className={cn(
            "fixed top-0 bottom-0 left-0 z-50 w-64 bg-sidebar border-r border-sidebar-border flex flex-col lg:hidden transition-transform duration-300 ease-out",
            isMobileOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="absolute right-4 top-4 z-10">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileOpen(false)}
              className="h-8 w-8 hover:bg-sidebar-accent"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          {/* Mobile sidebar is always expanded */}
          <div className="flex h-full flex-col justify-between p-4 md:p-5 select-none">
            <div className="space-y-6">
              <div className="flex items-center px-1">
                <Logo showText={true} size={28} className="gap-2.5" />
              </div>
              <nav className="flex flex-col gap-5">
                <div className="flex flex-col gap-1">
                  {renderNavLinks(mainNavItems)}
                </div>
                <div className="space-y-1.5">
                  <span className="px-3.5 text-[10px] font-bold tracking-wider text-muted-foreground/60 uppercase">
                    Creation
                  </span>
                  <div className="flex flex-col gap-1">
                    {renderNavLinks(creationNavItems)}
                  </div>
                </div>
              </nav>
            </div>
            <div className="space-y-5">
              <div className="px-1">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsMobileOpen(false);
                    router.push("/dashboard/billing");
                  }}
                  className="w-full bg-primary/10 hover:bg-primary/15 text-primary border border-primary/20 font-bold text-xs rounded-lg cursor-pointer flex items-center justify-start px-4.5 py-3 h-11 gap-3 shadow-sm"
                >
                  <Zap className="h-4 w-4 fill-current shrink-0" />
                  <span>Upgrade Plan</span>
                </Button>
              </div>
              <div className="space-y-3.5">
                <div className="flex flex-col gap-1 border-b border-border/10 pb-3">
                  {renderNavLinks(bottomNavItems)}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <div className="flex items-center justify-between p-1.5 rounded-lg hover:bg-sidebar-accent/50 cursor-pointer transition-colors group">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar className="h-8 w-8 border border-border/20 shrink-0">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                            {userInitials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col text-left min-w-0 leading-none">
                          <span className="text-xs font-semibold text-foreground truncate">
                            {user?.name || "Alex Rivera"}
                          </span>
                          <span className="text-[9px] text-muted-foreground font-medium mt-1 truncate">
                            PRO &bull; 850/1000 AI Cr...
                          </span>
                        </div>
                      </div>
                      <MoreVertical className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <div className="flex items-center gap-2.5 p-2">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                          {userInitials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col leading-none">
                        <span className="text-xs font-semibold text-foreground">
                          {user?.name || "Alex Rivera"}
                        </span>
                        <span className="text-[10px] text-muted-foreground truncate max-w-[150px] mt-0.5">
                          {user?.email || "alex@example.com"}
                        </span>
                      </div>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link
                        href="/dashboard/settings"
                        onClick={() => setIsMobileOpen(false)}
                        className="cursor-pointer gap-2.5"
                      >
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span>Profile Settings</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setIsMobileOpen(false);
                        logout();
                      }}
                      className="text-destructive focus:text-destructive cursor-pointer gap-2.5"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </aside>

        {/* ── Main Panel ────────────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          {/* Top Header Navbar */}
          <header className="h-16 border-b border-border/40 flex items-center justify-between px-4 md:px-8 shrink-0 bg-background/50 backdrop-blur-md z-10">
            {/* Left Block: Mobile Menu & Dynamic Breadcrumbs */}
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden h-9 w-9 text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                onClick={() => setIsMobileOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </Button>

              {/* Dynamic Breadcrumbs */}
              {renderBreadcrumbs()}
            </div>

            {/* Center Block: Search Bar (Hides on Mobile, responsive widths) */}
            <div className="hidden md:flex items-center relative w-60 lg:w-80">
              <Search className="absolute left-3 h-4 w-4 text-muted-foreground/60" />
              <input
                type="text"
                placeholder="Search or jump to..."
                className="w-full h-9 pl-9 pr-12 rounded-lg bg-secondary/40 border border-border/40 text-xs font-medium placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all bg-transparent text-foreground"
              />
              <kbd className="absolute right-2.5 pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border border-border/60 bg-secondary/80 px-1.5 font-sans text-[10px] font-bold text-muted-foreground/80 opacity-100">
                <span className="text-[8px]">⌘</span>K
              </kbd>
            </div>

            {/* Right Block: Controls (bell, theme, create button) */}
            <div className="flex items-center gap-2.5 md:gap-3 shrink-0">
              {/* Notification Bell */}
              <Button
                variant="ghost"
                size="icon"
                className="relative h-9 w-9 text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
              >
                <Bell className="h-4.5 w-4.5" />
                <span className="absolute top-2 right-2.5 h-1.5 w-1.5 rounded-full bg-primary" />
              </Button>

              {/* Theme Toggle */}
              <div className="shrink-0">
                <ThemeToggle />
              </div>

              {/* Create CTA Button */}
              <Button
                size="sm"
                onClick={() => setIsCreateOpen(true)}
                className="gap-1.5 font-semibold text-xs h-8 px-3.5 rounded-lg shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Create
              </Button>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 overflow-y-auto bg-background/50">
            {children}
          </main>
        </div>
      </div>

      {/* Create Project Modal (top-bar "+ Create") */}
      <NewProjectDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </TooltipProvider>
  );
}
