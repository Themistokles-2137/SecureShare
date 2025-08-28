import { z } from 'zod';

// SLO Configuration Schema
export const SLOConfigSchema = z.object({
  // Service Level Indicators (SLIs)
  slis: z.object({
    apiLatencyP95: z.object({
      target: z.number(), // Target latency in ms
      warning: z.number(), // Warning threshold in ms
      critical: z.number(), // Critical threshold in ms
    }),
    successRate: z.object({
      target: z.number(), // Target success rate (%)
      warning: z.number(), // Warning threshold (%)
      critical: z.number(), // Critical threshold (%)
    }),
    uptime: z.object({
      target: z.number(), // Target uptime (%)
      warning: z.number(), // Warning threshold (%)
      critical: z.number(), // Critical threshold (%)
    }),
    scanResponseTime: z.object({
      target: z.number(), // Target scan time in ms
      warning: z.number(), // Warning threshold in ms
      critical: z.number(), // Critical threshold in ms
    }),
    threatDetectionRate: z.object({
      target: z.number(), // Target detection rate (%)
      warning: z.number(), // Warning threshold (%)
      critical: z.number(), // Critical threshold (%)
    }),
  }),
  
  // Service Level Objectives (SLOs) - Time-based targets
  slos: z.object({
    // Monthly targets
    monthly: z.object({
      availability: z.number(), // 99.9% uptime
      errorBudget: z.number(), // 0.1% error budget
      latencyCompliance: z.number(), // 95% of requests under target latency
    }),
    
    // Daily targets
    daily: z.object({
      maxDowntime: z.number(), // Max downtime in minutes
      maxFailedRequests: z.number(), // Max failed requests per day
      avgResponseTime: z.number(), // Average response time target
    }),
  }),
  
  // Service Level Agreements (SLAs) - Customer-facing commitments
  slas: z.object({
    availability: z.object({
      commitment: z.number(), // 99.5% availability commitment
      penalty: z.string(), // Penalty description
    }),
    performance: z.object({
      commitment: z.number(), // Response time commitment in ms
      penalty: z.string(), // Penalty description
    }),
    security: z.object({
      scanTimeCommitment: z.number(), // Max scan time commitment
      threatDetectionCommitment: z.number(), // Min detection rate commitment
    }),
  }),
});

export type SLOConfig = z.infer<typeof SLOConfigSchema>;

// Default SLO Configuration
export const DEFAULT_SLO_CONFIG: SLOConfig = {
  slis: {
    apiLatencyP95: {
      target: 200, // Target: 200ms
      warning: 400, // Warning at 400ms
      critical: 800, // Critical at 800ms
    },
    successRate: {
      target: 99.5, // Target: 99.5%
      warning: 98.0, // Warning at 98%
      critical: 95.0, // Critical at 95%
    },
    uptime: {
      target: 99.9, // Target: 99.9%
      warning: 99.5, // Warning at 99.5%
      critical: 99.0, // Critical at 99%
    },
    scanResponseTime: {
      target: 80, // Target: 80ms
      warning: 150, // Warning at 150ms
      critical: 300, // Critical at 300ms
    },
    threatDetectionRate: {
      target: 100, // Target: 100%
      warning: 98, // Warning at 98%
      critical: 95, // Critical at 95%
    },
  },
  
  slos: {
    monthly: {
      availability: 99.9, // 99.9% monthly uptime
      errorBudget: 0.1, // 0.1% error budget
      latencyCompliance: 95, // 95% of requests under target latency
    },
    daily: {
      maxDowntime: 1.44, // Max 1.44 minutes downtime per day (99.9% uptime)
      maxFailedRequests: 50, // Max 50 failed requests per day
      avgResponseTime: 150, // Average response time under 150ms
    },
  },
  
  slas: {
    availability: {
      commitment: 99.5, // 99.5% availability commitment to customers
      penalty: "5% service credit for each hour below 99.5% availability",
    },
    performance: {
      commitment: 500, // 500ms response time commitment
      penalty: "10% service credit if P95 latency exceeds 500ms for 1 hour",
    },
    security: {
      scanTimeCommitment: 200, // Max 200ms scan time
      threatDetectionCommitment: 95, // Min 95% threat detection rate
    },
  },
};

// Alert severity levels
export enum AlertSeverity {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical',
}

// Alert types
export enum AlertType {
  SLI_BREACH = 'sli_breach',
  SLO_RISK = 'slo_risk',
  SLA_VIOLATION = 'sla_violation',
  ERROR_BUDGET_EXHAUSTED = 'error_budget_exhausted',
}

// Alert schema
export const AlertSchema = z.object({
  id: z.string(),
  type: z.nativeEnum(AlertType),
  severity: z.nativeEnum(AlertSeverity),
  metric: z.string(),
  currentValue: z.number(),
  threshold: z.number(),
  message: z.string(),
  timestamp: z.date(),
  resolved: z.boolean().default(false),
  actions: z.array(z.string()),
});

export type Alert = z.infer<typeof AlertSchema>;

// Action types for automated responses
export enum ActionType {
  SCALE_UP = 'scale_up',
  RESTART_SERVICE = 'restart_service',
  ENABLE_CIRCUIT_BREAKER = 'enable_circuit_breaker',
  NOTIFY_ONCALL = 'notify_oncall',
  REDUCE_SCAN_DEPTH = 'reduce_scan_depth',
  ENABLE_FALLBACK_MODE = 'enable_fallback_mode',
  CREATE_INCIDENT = 'create_incident',
}

// Automated action configuration
export const AUTOMATED_ACTIONS = {
  [AlertType.SLI_BREACH]: {
    [AlertSeverity.WARNING]: [ActionType.NOTIFY_ONCALL],
    [AlertSeverity.CRITICAL]: [
      ActionType.NOTIFY_ONCALL,
      ActionType.ENABLE_CIRCUIT_BREAKER,
      ActionType.CREATE_INCIDENT,
    ],
  },
  [AlertType.SLO_RISK]: {
    [AlertSeverity.WARNING]: [ActionType.NOTIFY_ONCALL],
    [AlertSeverity.CRITICAL]: [
      ActionType.SCALE_UP,
      ActionType.NOTIFY_ONCALL,
    ],
  },
  [AlertType.SLA_VIOLATION]: {
    [AlertSeverity.CRITICAL]: [
      ActionType.CREATE_INCIDENT,
      ActionType.NOTIFY_ONCALL,
      ActionType.ENABLE_FALLBACK_MODE,
    ],
  },
  [AlertType.ERROR_BUDGET_EXHAUSTED]: {
    [AlertSeverity.CRITICAL]: [
      ActionType.ENABLE_CIRCUIT_BREAKER,
      ActionType.REDUCE_SCAN_DEPTH,
      ActionType.CREATE_INCIDENT,
    ],
  },
};