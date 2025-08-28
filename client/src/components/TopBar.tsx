import { Menu, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TopBarProps {
  onMenuClick: () => void;
  systemStatus: string;
}

export default function TopBar({ onMenuClick, systemStatus }: TopBarProps) {
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'operational':
      case 'healthy':
        return 'bg-green-100 text-green-800';
      case 'degraded':
        return 'bg-yellow-100 text-yellow-800';
      case 'down':
      case 'error':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status.toLowerCase()) {
      case 'operational':
        return 'All Systems Operational';
      case 'healthy':
        return 'System Healthy';
      case 'degraded':
        return 'Degraded Performance';
      case 'down':
        return 'System Down';
      case 'error':
        return 'System Error';
      default:
        return 'Status Unknown';
    }
  };

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={onMenuClick}
            className="lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">File Upload & Security</h2>
            <p className="text-sm text-gray-500">Secure file processing with real-time SRE monitoring</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* System Status */}
          <div className={cn(
            "flex items-center space-x-2 px-3 py-1 rounded-full",
            getStatusColor(systemStatus)
          )}>
            <div className={cn(
              "w-2 h-2 rounded-full",
              systemStatus.toLowerCase() === 'operational' ? 'bg-green-500 animate-pulse' : 'bg-current'
            )} />
            <span className="text-sm font-medium">
              {getStatusText(systemStatus)}
            </span>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-3 pl-3 border-l border-gray-200">
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                <User className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">Admin</p>
                <p className="text-xs text-gray-500">SRE Engineer</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
