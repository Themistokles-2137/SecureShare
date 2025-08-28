import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Clock, CheckCircle, Server, Shield, ArrowUp, ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";

export default function SLIMetrics() {
  const { data: sliData, isLoading } = useQuery({
    queryKey: ['/api/sli/current'],
    queryFn: () => api.getCurrentSLI(),
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  const metrics = [
    {
      title: "API Latency (P95)",
      value: sliData?.current.apiLatencyP95,
      unit: "ms",
      target: "< 500ms",
      change: sliData?.changes.latencyChange || 0,
      changeUnit: "ms",
      icon: Clock,
      color: "blue",
    },
    {
      title: "Upload Success Rate",
      value: sliData?.current.successRate,
      unit: "%",
      target: "> 99%",
      change: sliData?.changes.successRateChange || 0,
      changeUnit: "%",
      icon: CheckCircle,
      color: "green",
    },
    {
      title: "System Uptime",
      value: sliData?.current.uptime,
      unit: "%",
      target: "> 99.9%",
      change: 0, // Would need historical data for real change
      changeUnit: "%",
      icon: Server,
      color: "green",
    },
    {
      title: "Threats Detected",
      value: sliData?.current.threatsDetected,
      unit: "",
      target: "Detection: 100%",
      change: sliData?.changes.threatChange || 0,
      changeUnit: "",
      icon: Shield,
      color: "orange",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {[...Array(4)].map((_, index) => (
          <Card key={index}>
            <CardContent className="p-6 animate-pulse">
              <div className="h-20 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
      {metrics.map((metric, index) => {
        const Icon = metric.icon;
        const isPositiveChange = metric.change > 0;
        const isNegativeChange = metric.change < 0;
        
        // For latency, negative change is good; for others, positive change is generally good
        const isGoodChange = metric.title.includes("Latency") 
          ? isNegativeChange 
          : isPositiveChange;

        return (
          <Card key={index}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">{metric.title}</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {metric.value !== undefined && metric.value !== null
                      ? (typeof metric.value === 'number' 
                          ? metric.value.toFixed(metric.unit === '%' ? 1 : 0)
                          : metric.value
                        ) + metric.unit
                      : '—'
                    }
                  </p>
                </div>
                <div className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center",
                  metric.color === 'blue' && "bg-blue-100",
                  metric.color === 'green' && "bg-green-100",
                  metric.color === 'orange' && "bg-orange-100"
                )}>
                  <Icon className={cn(
                    "h-6 w-6",
                    metric.color === 'blue' && "text-blue-600",
                    metric.color === 'green' && "text-green-600",
                    metric.color === 'orange' && "text-orange-600"
                  )} />
                </div>
              </div>
              
              {metric.change !== 0 && (
                <div className="flex items-center space-x-2 mb-3">
                  {isNegativeChange ? (
                    <ArrowDown className={cn(
                      "h-4 w-4",
                      isGoodChange ? "text-green-600" : "text-red-600"
                    )} />
                  ) : (
                    <ArrowUp className={cn(
                      "h-4 w-4",
                      isGoodChange ? "text-green-600" : "text-red-600"
                    )} />
                  )}
                  <span className={cn(
                    "text-sm font-medium",
                    isGoodChange ? "text-green-600" : "text-red-600"
                  )}>
                    {Math.abs(metric.change)}{metric.changeUnit}
                  </span>
                  <span className="text-sm text-gray-500">vs yesterday</span>
                </div>
              )}
              
              <div className="text-xs text-gray-500">
                Target: <span className="font-medium">{metric.target}</span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
