import { cn } from "@/lib/utils";
import { X, Upload, BarChart3, History, Gauge, TrendingUp, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const [location, setLocation] = useLocation();
  
  const menuItems = [
    {
      title: "Main",
      items: [
        { icon: Upload, label: "File Upload", href: "/upload", active: location === "/" || location === "/upload" },
        { icon: BarChart3, label: "Dashboard", href: "/dashboard", active: location === "/dashboard" },
        { icon: History, label: "Upload History", href: "/history", active: location === "/history" },
      ],
    },
    {
      title: "SRE Monitoring",
      items: [
        { icon: Gauge, label: "SLI Metrics", href: "/sli-metrics", active: location === "/sli-metrics" },
        { icon: TrendingUp, label: "Performance Analysis", href: "/performance", active: location === "/performance" },
        { icon: AlertTriangle, label: "Alerts", href: "/alerts", active: location === "/alerts" },
      ],
    },
  ];

  const handleNavigation = (href: string) => {
    setLocation(href);
    onClose();
  };

  return (
    <>
      {/* Overlay */}
      {open && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <aside className={cn(
        "fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white shadow-lg border-r border-gray-200 transform transition-transform duration-300 ease-in-out",
        open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <Upload className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">SecureUpload</h1>
              <p className="text-sm text-gray-500">SRE Platform</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="lg:hidden"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        
        <nav className="mt-6">
          {menuItems.map((section, sectionIndex) => (
            <div key={sectionIndex} className="px-6 mb-6">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                {section.title}
              </h3>
              <ul className="space-y-2">
                {section.items.map((item, itemIndex) => {
                  const Icon = item.icon;
                  return (
                    <li key={itemIndex}>
                      <button
                        onClick={() => handleNavigation(item.href)}
                        className={cn(
                          "flex items-center w-full px-3 py-2 text-sm font-medium rounded-lg transition-colors",
                          item.active
                            ? "text-blue-600 bg-blue-50 border-l-4 border-blue-600"
                            : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                        )}
                        data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        <Icon className="mr-3 h-4 w-4" />
                        {item.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
