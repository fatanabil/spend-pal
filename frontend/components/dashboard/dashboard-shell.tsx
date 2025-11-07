"use client";

import { usePathname, useRouter } from "next/navigation";
import { startTransition, useEffect, useState } from "react";
import {
  LayoutDashboard,
  Layers3,
  ListChecks,
  LogOut,
  PieChart,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const NAV_ITEMS = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Transactions",
    href: "/transactions",
    icon: ListChecks,
  },
  {
    label: "Categories",
    href: "/categories",
    icon: Layers3,
  },
  {
    label: "Wallets",
    href: "/wallets",
    icon: Wallet,
  },
  {
    label: "Reports",
    href: "/reports",
    icon: PieChart,
  },
] as const;

function resolveTitle(pathname: string) {
  const match = NAV_ITEMS.find((item) => pathname.startsWith(item.href));
  return match ? match.label : "Dashboard";
}

export function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isNavigating, setIsNavigating] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const title = resolveTitle(pathname ?? "");

  useEffect(() => {
    setIsNavigating(false);
  }, [pathname]);

  const handleNavigate = (href: string) => {
    if (href === pathname) return;
    setIsNavigating(true);
    startTransition(() => {
      router.push(href);
    });
  };

  const openLogoutDialog = () => {
    setLogoutConfirmOpen(true);
  };

  const handleLogoutConfirm = () => {
    logout();
    setLogoutConfirmOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-muted/30">
      {isNavigating ? (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-9998 h-1 overflow-hidden bg-primary/20">
          <div className="h-full w-full origin-left animate-progress bg-primary" />
        </div>
      ) : null}
      <aside className="hidden w-64 flex-col border-r bg-card/70 px-4 pb-6 pt-8 backdrop-blur lg:flex xl:w-72">
        <div className="flex items-center gap-2 px-2">
          <div className="size-9 rounded-full bg-primary/10" />
          <div>
            <p className="text-sm font-semibold text-foreground">Spend-Pal</p>
            <p className="text-xs text-muted-foreground">Expense Tracker</p>
          </div>
        </div>

        <nav className="mt-8 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);
            return (
              <button
                key={item.href}
                type="button"
                onClick={() => handleNavigate(item.href)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                )}
              >
                <Icon className="size-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3 border-t pt-6 text-sm">
          <div>
            <p className="font-medium text-foreground">{user?.name ?? "Pengguna"}</p>
            <p className="text-muted-foreground text-xs">{user?.email ?? "-"}</p>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start gap-2 text-destructive hover:text-destructive"
            onClick={openLogoutDialog}
          >
            <LogOut className="size-4" />
            Logout
          </Button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur">
          <div className="flex h-16 flex-wrap items-center gap-3 px-3 sm:px-6">
            <h1 className="text-lg font-semibold text-foreground">{title}</h1>
            <nav className="ml-auto flex items-center gap-2 lg:hidden">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = pathname.startsWith(item.href);
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => handleNavigate(item.href)}
                    className={cn(
                      "flex size-9 items-center justify-center rounded-full border transition-colors",
                      isActive
                        ? "border-primary/50 bg-primary/10 text-primary"
                        : "border-transparent text-muted-foreground hover:border-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4" />
                  </button>
                );
              })}
            </nav>
            <div className="hidden items-center gap-3 lg:ml-auto lg:flex">
              <div className="text-sm">
                <p className="font-medium text-foreground">{user?.name ?? "Pengguna"}</p>
                <p className="text-muted-foreground text-xs">{user?.email ?? "-"}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive"
                onClick={openLogoutDialog}
                aria-label="Logout"
              >
                <LogOut className="size-4" />
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-3 py-8 sm:px-6 lg:px-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      <AlertDialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Keluar dari Spend-Pal?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda akan keluar dari dashboard saat ini. Login kembali diperlukan untuk mengakses data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLogoutConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-white"
            >
              Keluar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

