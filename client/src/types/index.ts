export interface FileUploadResult {
  success: boolean;
  file?: {
    id: string;
    originalName: string;
    size: number;
    uploadedAt: string;
  };
  scanResults?: {
    status: 'clean' | 'malicious' | 'unknown';
    scanTime: number;
    threats?: string[];
    confidence?: number;
  };
  error?: string;
}

export interface SLIMetrics {
  current: {
    timestamp: string;
    apiLatencyP95: number;
    successRate: number;
    uptime: number;
    threatsDetected: number;
    uploadVolume: number;
  };
  changes: {
    latencyChange: number;
    successRateChange: number;
    threatChange: number;
  };
}

export interface UploadStats {
  total: number;
  successful: number;
  failed: number;
  threatsBlocked: number;
}

export interface HistoricalData {
  timestamp: string;
  apiLatencyP95: number;
  successRate: number;
  uptime: number;
  threatsDetected: number;
  uploadVolume: number;
}

export interface AnalysisReport {
  proposedSLOs: {
    scanResponseTime: { target: number; current: number; achievable: boolean };
    uptime: { target: number; current: number; achievable: boolean };
    successRate: { target: number; current: number; achievable: boolean };
  };
  historicalAnalysis: {
    deploymentImpact: number;
    trafficImpact: number;
    externalImpact: number;
  };
  simulationResults: {
    p95ResponseTime: number;
    averageUptime: number;
    successRate: number;
  };
  recommendations: string[];
}

export interface SystemStatus {
  status: string;
  services: {
    upload: string;
    scanner: string;
    database: string;
  };
  metrics: {
    timestamp: string;
    apiLatencyP95: number;
    successRate: number;
    uptime: number;
    threatsDetected: number;
    uploadVolume: number;
  };
  activeScans: number;
  timestamp: string;
}

export interface UploadFile {
  id: string;
  originalName: string;
  size: number;
  type: string;
  uploadedAt: string;
  scanStatus: 'pending' | 'scanning' | 'clean' | 'malicious' | 'unknown';
  scanResults?: any;
}
