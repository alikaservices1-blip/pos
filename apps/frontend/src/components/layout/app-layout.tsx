import {
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  X
} from "lucide-react";
import { useCallback } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useShallow } from "zustand/react/shallow";
import { hasPermission } from "../../lib/permissions";
import { cn } from "../../lib/utils";
import { menuItems } from "../../routes/menu-access";
import { socket } from "../../services/socket";
import { useAuthStore } from "../../stores/auth-store";
import { useThemeStore } from "../../stores/theme-store";
import { useUiStore } from "../../stores/ui-store";
import { Button } from "../ui/button";

export const AppLayout = () => {
  const { user, logout } = useAuthStore(useShallow((state) => ({ user: state.user, logout: state.logout })));
  const theme = useThemeStore(useShallow((state) => ({ dark: state.dark, toggle: state.toggle })));
  const { mobileSidebarOpen, setMobileSidebarOpen, sidebarCollapsed, toggleSidebar } = useUiStore(
    useShallow((state) => ({
      mobileSidebarOpen: state.mobileSidebarOpen,
      setMobileSidebarOpen: state.setMobileSidebarOpen,
      sidebarCollapsed: state.sidebarCollapsed,
      toggleSidebar: state.toggleSidebar
    }))
  );
  const navigate = useNavigate();
  const visibleMenuItems = menuItems.filter((item) =>
    hasPermission(user?.permissions, item.permission)
  );

  const handleLogout = useCallback(async () => {
    await logout();
    socket.disconnect();
    navigate("/login");
  }, [logout, navigate]);

  const sidebar = (
    <aside className={cn("flex h-full flex-col border-r bg-card transition-all duration-200", sidebarCollapsed ? "lg:w-[76px]" : "lg:w-[17rem]")}>
      <div className={cn("flex h-16 items-center border-b px-4", sidebarCollapsed ? "lg:justify-center" : "justify-between")}>
        <div className="flex min-w-0 items-center gap-3">
          <img src="/logo.png" alt="POS Logo" className="h-14 w-14 shrink-0 object-contain" />
          <div className={cn("min-w-0", sidebarCollapsed && "lg:hidden")}>
            <p className="truncate text-sm font-bold">Alika POS</p>
            <p className="truncate text-xs text-muted-foreground">Retail operations</p>
          </div>
        </div>
        <Button className="lg:hidden" variant="ghost" size="icon" onClick={() => setMobileSidebarOpen(false)} aria-label="Close navigation">
          <X className="h-4 w-4" />
        </Button>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {visibleMenuItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileSidebarOpen(false)}
            className={({ isActive }) =>
              cn(
                "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition",
                sidebarCollapsed && "lg:justify-center lg:px-0",
                isActive ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )
            }
            title={sidebarCollapsed ? item.label : undefined}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span className={cn("truncate", sidebarCollapsed && "lg:hidden")}>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className={cn("fixed inset-y-0 left-0 z-30 hidden lg:block", sidebarCollapsed ? "w-[76px]" : "w-[17rem]")}>{sidebar}</div>

      {mobileSidebarOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-black/45" aria-label="Close navigation" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative h-full w-[min(320px,88vw)]">{sidebar}</div>
        </div>
      ) : null}

      <div className={cn("transition-all duration-200", sidebarCollapsed ? "lg:pl-[76px]" : "lg:pl-[17rem]")}>
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b bg-background/90 px-4 backdrop-blur lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button className="lg:hidden" variant="ghost" size="icon" onClick={() => setMobileSidebarOpen(true)} aria-label="Open navigation">
              <Menu className="h-4 w-4" />
            </Button>
            <Button className="hidden lg:flex" variant="ghost" size="icon" onClick={toggleSidebar} aria-label="Toggle sidebar">
              <Menu className="h-4 w-4" />
            </Button>
            <div className="hidden h-10 min-w-[260px] items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground md:flex">
              <Search className="h-4 w-4" />
              Search products, invoices, customers
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={theme.toggle} aria-label="Toggle dark mode">
              {theme.dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <div className="hidden border-l pl-3 text-right sm:block">
              <p className="text-sm font-semibold">{user?.name ?? "Operator"}</p>
              <p className="text-xs text-muted-foreground">{user?.role} {user?.outlet ? `- ${user.outlet}` : ""}</p>
            </div>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </header>
        <main className="p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
