import { ReactNode, useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Car, Package, DollarSign, LayoutDashboard, Menu, X, FileText, Palette, FileCheck, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

interface DashboardLayoutProps {
  children: ReactNode;
}

export const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();

  // Check if mobile on mount and window resize
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setIsSidebarOpen(false);
      }
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/" },
    { id: "sales", label: "Sales", icon: DollarSign, path: "/sales" },
    { id: "dvla-documents", label: "DVLA Documents", icon: FileCheck, path: "/dvla-documents" },
    { id: "reports", label: "Reports", icon: FileText, path: "/reports" },
    { id: "inventory", label: "Inventory", icon: Package, path: "/inventory" },
    { id: "plate-builder", label: "Plate Design Builder", icon: Palette, path: "/plate-builder" },
  ];

  const handleNavClick = () => {
    if (isMobile) {
      setIsSidebarOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile overlay */}
      {isMobile && isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 w-64 bg-sidebar border-r border-sidebar-border transition-transform duration-300 z-50 ${
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      }`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-sidebar-border">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sidebar-primary to-sidebar-primary/70 flex items-center justify-center shadow-glow">
                  <Car className="w-5 h-5 text-sidebar-primary-foreground" />
                </div>
                <div>
                  <h1 className="brand-font text-2xl text-sidebar-foreground">B&S BiTz</h1>
                  <p className="text-xs text-muted-foreground">Plate Manager</p>
                </div>
              </div>
              {isMobile && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsSidebarOpen(false)}
                  className="text-sidebar-foreground hover:bg-sidebar-accent/50"
                >
                  <X className="w-5 h-5" />
                </Button>
              )}
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  onClick={handleNavClick}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                      : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User Info & Logout */}
          <div className="p-4 border-t border-sidebar-border">
            <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-sidebar-accent/30 mb-2">
              <User className="w-5 h-5 text-sidebar-foreground" />
              <div className="flex-1">
                <p className="font-medium text-sidebar-foreground text-sm">{user?.username}</p>
                <p className="text-xs text-muted-foreground">{user?.location}</p>
              </div>
            </div>
            <Button
              onClick={logout}
              variant="outline"
              className="w-full flex items-center gap-2 text-sidebar-foreground hover:bg-destructive/10 hover:text-destructive border-sidebar-border"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </Button>
          </div>

        </div>
      </div>

      {/* Main Content */}
      <div className={`transition-all duration-300 ${
        isSidebarOpen && !isMobile ? "ml-64" : "ml-0"
      }`}>
        {/* Toggle Button - positioned in top-left of content area */}
        <div className="sticky top-0 z-30 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border/40 px-4 sm:px-8 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="hover:bg-accent"
            >
              <Menu className="w-5 h-5" />
            </Button>

            {/* Centered Logo */}
            <div className={`absolute left-1/2 -translate-x-1/2 flex items-center gap-2 ${isSidebarOpen && !isMobile ? 'hidden' : 'flex'}`}>
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                <Car className="w-4 h-4 text-primary-foreground" />
              </div>
              <h1 className="brand-font text-xl font-semibold">B&S BiTz</h1>
            </div>

            {/* Empty space for balance */}
            <div className="w-10"></div>
          </div>
        </div>

        {/* Page Content */}
        <div className="p-8">
          {children}
        </div>
      </div>
    </div>
  );
};
