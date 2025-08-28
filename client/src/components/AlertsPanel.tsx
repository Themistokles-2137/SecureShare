import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle, Clock, Shield, AlertCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const api = {
  getActiveAlerts: () => fetch('/api/alerts/active').then(r => r.json()),
  getRecentActions: () => fetch('/api/alerts/recent-actions').then(r => r.json()),
  getSystemState: () => fetch('/api/system/state').then(r => r.json()),
  resolveAlert: (alertId: string) => 
    fetch(`/api/alerts/${alertId}/resolve`, { method: 'POST' }).then(r => r.json()),
};

export function AlertsPanel() {
  const { data: alertsData } = useQuery({
    queryKey: ['/api/alerts/active'],
    queryFn: api.getActiveAlerts,
    refetchInterval: 5000,
  });

  const { data: actionsData } = useQuery({
    queryKey: ['/api/alerts/recent-actions'],
    queryFn: api.getRecentActions,
    refetchInterval: 10000,
  });

  const { data: systemState } = useQuery({
    queryKey: ['/api/system/state'],
    queryFn: api.getSystemState,
    refetchInterval: 5000,
  });

  const alerts = alertsData?.alerts || [];
  const actions = actionsData?.actions || [];

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return AlertTriangle;
      case 'warning': return AlertCircle;
      default: return CheckCircle;
    }
  };

  return (
    <div className="space-y-6">
      {/* System State Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            System State & SLO Compliance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-600">Circuit Breaker</div>
              <div className={cn(
                "text-lg font-semibold",
                systemState?.circuitBreakerEnabled ? "text-red-600" : "text-green-600"
              )}>
                {systemState?.circuitBreakerEnabled ? "ENABLED" : "DISABLED"}
              </div>
            </div>
            
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-600">Fallback Mode</div>
              <div className={cn(
                "text-lg font-semibold",
                systemState?.fallbackModeEnabled ? "text-yellow-600" : "text-green-600"
              )}>
                {systemState?.fallbackModeEnabled ? "ACTIVE" : "NORMAL"}
              </div>
            </div>
            
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-600">Scan Performance</div>
              <div className={cn(
                "text-lg font-semibold",
                systemState?.scanDepthReduced ? "text-yellow-600" : "text-green-600"
              )}>
                {systemState?.scanDepthReduced ? "REDUCED" : "NORMAL"}
              </div>
            </div>
            
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-600">Error Budget</div>
              <div className={cn(
                "text-lg font-semibold",
                systemState?.errorBudget?.exhausted ? "text-red-600" : "text-green-600"
              )}>
                {systemState?.errorBudget?.usedPercent?.toFixed(1) || 0}%
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SLO Thresholds */}
      <Card>
        <CardHeader>
          <CardTitle>SLO Thresholds & Limits</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {systemState?.sloLimits && Object.entries(systemState.sloLimits).map(([metric, limits]: [string, any]) => (
              <div key={metric} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <div className="font-medium text-gray-900">
                    {metric.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                  </div>
                  <div className="text-sm text-gray-600">
                    Target: {limits.target}{metric.includes('Rate') || metric.includes('uptime') ? '%' : 'ms'}
                  </div>
                </div>
                <div className="flex gap-4 text-sm">
                  <div className="text-yellow-600">
                    Warning: {limits.warning}{metric.includes('Rate') || metric.includes('uptime') ? '%' : 'ms'}
                  </div>
                  <div className="text-red-600">
                    Critical: {limits.critical}{metric.includes('Rate') || metric.includes('uptime') ? '%' : 'ms'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Active Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Active Alerts ({alerts.length})</span>
            {alerts.length === 0 && (
              <Badge variant="outline" className="bg-green-100 text-green-800">
                All Systems Normal
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {alerts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <CheckCircle className="w-12 h-12 mx-auto mb-3 text-green-500" />
              <p>No active alerts. System is operating within SLO parameters.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map((alert: any) => {
                const SeverityIcon = getSeverityIcon(alert.severity);
                return (
                  <div key={alert.id} className={cn(
                    "p-4 rounded-lg border",
                    getSeverityColor(alert.severity)
                  )}>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <SeverityIcon className="w-5 h-5 mt-0.5" />
                        <div>
                          <div className="font-medium">{alert.message}</div>
                          <div className="text-sm opacity-75 mt-1">
                            Metric: {alert.metric} | Current: {alert.currentValue} | Threshold: {alert.threshold}
                          </div>
                          <div className="text-sm opacity-75">
                            {new Date(alert.timestamp).toLocaleString()}
                          </div>
                          {alert.actions.length > 0 && (
                            <div className="text-sm mt-2">
                              <span className="font-medium">Actions Triggered: </span>
                              {alert.actions.join(', ')}
                            </div>
                          )}
                        </div>
                      </div>
                      <button 
                        className="text-gray-400 hover:text-gray-600"
                        onClick={() => api.resolveAlert(alert.id)}
                        data-testid={`button-resolve-alert-${alert.id}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Automated Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Recent Automated Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {actions.length === 0 ? (
            <div className="text-center py-6 text-gray-500">
              <p>No recent automated actions performed.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {actions.map((action: any) => (
                <div key={action.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <div className="font-medium text-gray-900">{action.actionType.replace(/_/g, ' ')}</div>
                    <div className="text-sm text-gray-600">{action.details}</div>
                  </div>
                  <div className="text-right">
                    <div className={cn(
                      "text-sm font-medium",
                      action.success ? "text-green-600" : "text-red-600"
                    )}>
                      {action.success ? "SUCCESS" : "FAILED"}
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(action.executedAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}