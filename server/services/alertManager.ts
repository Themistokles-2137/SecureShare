import { randomUUID } from 'crypto';
import { 
  Alert, 
  AlertType, 
  AlertSeverity, 
  ActionType,
  AUTOMATED_ACTIONS,
  DEFAULT_SLO_CONFIG,
  SLOConfig 
} from '../../shared/slo-config.js';

export interface SLIReading {
  metric: string;
  value: number;
  timestamp: Date;
}

export interface AlertAction {
  id: string;
  alertId: string;
  actionType: ActionType;
  executedAt: Date;
  success: boolean;
  details: string;
}

export class AlertManager {
  private alerts: Alert[] = [];
  private executedActions: AlertAction[] = [];
  private config: SLOConfig;
  private circuitBreakerEnabled = false;
  private fallbackModeEnabled = false;
  private scanDepthReduced = false;

  constructor(config: SLOConfig = DEFAULT_SLO_CONFIG) {
    this.config = config;
  }

  // Main evaluation method called by SLI tracker
  evaluateSLIs(readings: SLIReading[]): Alert[] {
    const newAlerts: Alert[] = [];

    for (const reading of readings) {
      const alert = this.checkThresholds(reading);
      if (alert) {
        newAlerts.push(alert);
        this.alerts.push(alert);
        
        // Execute automated actions
        this.executeAutomatedActions(alert);
      }
    }

    return newAlerts;
  }

  private checkThresholds(reading: SLIReading): Alert | null {
    const { metric, value, timestamp } = reading;
    
    let thresholds: { target: number; warning: number; critical: number } | undefined;
    
    // Map metric names to config
    switch (metric) {
      case 'api_latency_p95':
        thresholds = this.config.slis.apiLatencyP95;
        break;
      case 'success_rate':
        thresholds = this.config.slis.successRate;
        break;
      case 'uptime':
        thresholds = this.config.slis.uptime;
        break;
      case 'scan_response_time':
        thresholds = this.config.slis.scanResponseTime;
        break;
      case 'threat_detection_rate':
        thresholds = this.config.slis.threatDetectionRate;
        break;
      default:
        return null;
    }

    if (!thresholds) return null;

    // Determine severity based on thresholds
    let severity: AlertSeverity | null = null;
    let threshold: number = thresholds.target;
    let alertType = AlertType.SLI_BREACH;

    if (metric === 'success_rate' || metric === 'uptime' || metric === 'threat_detection_rate') {
      // For percentage metrics, lower values are worse
      if (value <= thresholds.critical) {
        severity = AlertSeverity.CRITICAL;
        threshold = thresholds.critical;
      } else if (value <= thresholds.warning) {
        severity = AlertSeverity.WARNING;
        threshold = thresholds.warning;
      }
    } else {
      // For latency/time metrics, higher values are worse
      if (value >= thresholds.critical) {
        severity = AlertSeverity.CRITICAL;
        threshold = thresholds.critical;
      } else if (value >= thresholds.warning) {
        severity = AlertSeverity.WARNING;
        threshold = thresholds.warning;
      }
    }

    if (!severity) return null;

    // Check if this violates SLA commitments
    if (this.violatesSLA(metric, value, severity)) {
      alertType = AlertType.SLA_VIOLATION;
    }

    return {
      id: randomUUID(),
      type: alertType,
      severity,
      metric,
      currentValue: value,
      threshold,
      message: this.generateAlertMessage(metric, value, threshold, severity),
      timestamp,
      resolved: false,
      actions: (AUTOMATED_ACTIONS[alertType] as any)?.[severity] || [],
    };
  }

  private violatesSLA(metric: string, value: number, severity: AlertSeverity): boolean {
    if (severity !== AlertSeverity.CRITICAL) return false;

    switch (metric) {
      case 'api_latency_p95':
        return value > this.config.slas.performance.commitment;
      case 'success_rate':
      case 'uptime':
        return value < this.config.slas.availability.commitment;
      case 'scan_response_time':
        return value > this.config.slas.security.scanTimeCommitment;
      case 'threat_detection_rate':
        return value < this.config.slas.security.threatDetectionCommitment;
      default:
        return false;
    }
  }

  private generateAlertMessage(metric: string, value: number, threshold: number, severity: AlertSeverity): string {
    const metricNames = {
      'api_latency_p95': 'API Latency (P95)',
      'success_rate': 'Success Rate',
      'uptime': 'System Uptime',
      'scan_response_time': 'Malware Scan Response Time',
      'threat_detection_rate': 'Threat Detection Rate',
    };

    const metricName = metricNames[metric as keyof typeof metricNames] || metric;
    const unit = metric.includes('rate') || metric.includes('uptime') ? '%' : 'ms';
    
    return `${severity.toUpperCase()}: ${metricName} is ${value}${unit}, exceeding ${threshold}${unit} threshold`;
  }

  private async executeAutomatedActions(alert: Alert): Promise<void> {
    const actions = (AUTOMATED_ACTIONS[alert.type] as any)?.[alert.severity] || [];
    
    for (const actionType of actions) {
      try {
        const success = await this.executeAction(actionType, alert);
        
        const actionRecord: AlertAction = {
          id: randomUUID(),
          alertId: alert.id,
          actionType,
          executedAt: new Date(),
          success,
          details: this.getActionDetails(actionType, success),
        };
        
        this.executedActions.push(actionRecord);
        
        console.log(`[AlertManager] Executed action ${actionType} for alert ${alert.id}: ${success ? 'SUCCESS' : 'FAILED'}`);
      } catch (error) {
        console.error(`[AlertManager] Failed to execute action ${actionType}:`, error);
      }
    }
  }

  private async executeAction(actionType: ActionType, alert: Alert): Promise<boolean> {
    switch (actionType) {
      case ActionType.SCALE_UP:
        return this.scaleUp();
      
      case ActionType.RESTART_SERVICE:
        return this.restartService();
      
      case ActionType.ENABLE_CIRCUIT_BREAKER:
        return this.enableCircuitBreaker();
      
      case ActionType.NOTIFY_ONCALL:
        return this.notifyOnCall(alert);
      
      case ActionType.REDUCE_SCAN_DEPTH:
        return this.reduceScanDepth();
      
      case ActionType.ENABLE_FALLBACK_MODE:
        return this.enableFallbackMode();
      
      case ActionType.CREATE_INCIDENT:
        return this.createIncident(alert);
      
      default:
        return false;
    }
  }

  private async scaleUp(): Promise<boolean> {
    // In production, this would trigger auto-scaling
    console.log('[Action] Scaling up service instances');
    return true;
  }

  private async restartService(): Promise<boolean> {
    // In production, this would restart unhealthy service instances
    console.log('[Action] Restarting service instances');
    return true;
  }

  private async enableCircuitBreaker(): Promise<boolean> {
    this.circuitBreakerEnabled = true;
    console.log('[Action] Circuit breaker enabled - rejecting additional requests');
    return true;
  }

  private async notifyOnCall(alert: Alert): Promise<boolean> {
    // In production, this would send notifications via PagerDuty, Slack, etc.
    console.log(`[Action] Notifying on-call engineer about ${alert.severity} alert: ${alert.message}`);
    return true;
  }

  private async reduceScanDepth(): Promise<boolean> {
    this.scanDepthReduced = true;
    console.log('[Action] Reducing malware scan depth to improve performance');
    return true;
  }

  private async enableFallbackMode(): Promise<boolean> {
    this.fallbackModeEnabled = true;
    console.log('[Action] Enabling fallback mode - basic file validation only');
    return true;
  }

  private async createIncident(alert: Alert): Promise<boolean> {
    // In production, this would create an incident in incident management system
    console.log(`[Action] Creating incident for ${alert.severity} alert: ${alert.message}`);
    return true;
  }

  private getActionDetails(actionType: ActionType, success: boolean): string {
    const actionDescriptions = {
      [ActionType.SCALE_UP]: 'Triggered auto-scaling to handle increased load',
      [ActionType.RESTART_SERVICE]: 'Restarted unhealthy service instances',
      [ActionType.ENABLE_CIRCUIT_BREAKER]: 'Enabled circuit breaker to protect system',
      [ActionType.NOTIFY_ONCALL]: 'Sent alert notification to on-call engineer',
      [ActionType.REDUCE_SCAN_DEPTH]: 'Reduced malware scan depth to improve performance',
      [ActionType.ENABLE_FALLBACK_MODE]: 'Enabled fallback mode with basic validation',
      [ActionType.CREATE_INCIDENT]: 'Created incident for tracking and resolution',
    };

    const description = actionDescriptions[actionType] || `Executed ${actionType}`;
    return success ? description : `Failed to execute: ${description}`;
  }

  // Public getters for current system state
  public getSystemState() {
    return {
      circuitBreakerEnabled: this.circuitBreakerEnabled,
      fallbackModeEnabled: this.fallbackModeEnabled,
      scanDepthReduced: this.scanDepthReduced,
      activeAlerts: this.alerts.filter(alert => !alert.resolved).length,
      totalAlerts: this.alerts.length,
    };
  }

  public getActiveAlerts(): Alert[] {
    return this.alerts.filter(alert => !alert.resolved);
  }

  public getRecentActions(limit = 10): AlertAction[] {
    return this.executedActions
      .sort((a, b) => b.executedAt.getTime() - a.executedAt.getTime())
      .slice(0, limit);
  }

  public resolveAlert(alertId: string): boolean {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.resolved = true;
      return true;
    }
    return false;
  }

  // Method to check error budget status
  public checkErrorBudget(): { exhausted: boolean; remaining: number; usedPercent: number } {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // Calculate monthly error budget usage
    const monthlyFailures = this.alerts.filter(
      alert => alert.timestamp >= monthStart && 
                alert.type === AlertType.SLI_BREACH &&
                alert.metric === 'success_rate'
    ).length;
    
    const totalRequests = 100000; // This would come from actual metrics
    const errorBudget = totalRequests * (this.config.slos.monthly.errorBudget / 100);
    const used = monthlyFailures;
    const remaining = errorBudget - used;
    const usedPercent = (used / errorBudget) * 100;
    
    return {
      exhausted: remaining <= 0,
      remaining: Math.max(0, remaining),
      usedPercent: Math.min(100, usedPercent),
    };
  }
}

// Singleton instance
export const alertManager = new AlertManager();