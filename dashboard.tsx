import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { Bell, Camera, Home, MonitorSmartphone, Settings } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Logo } from "@/components/wildguard/Logo";

export const Route = createFileRoute("/dashboard")({
  component: DashboardLayout,
});

const items = [
  { to: "/", label: "Home", icon: Home, exact: true },
  { to: "/dashboard/connect", label: "Connect Camera", icon: Camera },
  { to: "/dashboard/devices", label: "Connected Devices", icon: MonitorSmartphone },
  { to: "/dashboard/warnings", label: "Warnings", icon: Bell },
  { to: "/dashboard/settings", label: "Settings", icon: Settings },
] as const;

function DashboardLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="px-4 py-5">
          <Logo to="/dashboard" />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {items.map((item) => {
                  const active = item.to !== "/" && pathname.startsWith(item.to);
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton asChild isActive={active} size="lg" className="text-[0.95rem] font-semibold">
                        <Link to={item.to}>
                          <item.icon />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="p-4">
          <div className="rounded-2xl border bg-sidebar-accent p-4 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">Keep this page open</p>
            <p className="mt-1">This screen rings an alarm whenever a camera spots a wild animal.</p>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="bg-background">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur md:hidden">
          <SidebarTrigger />
          <Logo to="/dashboard" />
        </header>
        <main className="mx-auto w-full max-w-6xl px-5 py-8 md:px-8 md:py-10">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
