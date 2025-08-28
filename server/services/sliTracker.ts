import { storage } from '../storage.js';
import { InsertSLIMetric } from '../../shared/schema.js';
import { alertManager, SLIReading } from './alertManager.js';

export interface SLISnapshot {
  timestamp: Date;
  apiLatencyP95: number;
  successRate: number;
  uptime: number;
  threatsDetected: number;
  uploadVolume: number;
}

class SLITracker {
  private latencyMeasurements: number[] = [];
  private uploadResults: boolean[] = [];
  private threatCount: number = 0;
  private startTime: Date = new Date();
  private downtimeStart: Date | null = null;
  private totalDowntime: number = 0;

  async recordLatency(latencyMs: number): Promise<void> {
    this.latencyMeasurements.push(latencyMs);
    
    // Keep only last 100 measurements for real-time P95 calculation
    if (this.latencyMeasurements.length > 100) {
      this.latencyMeasurements.shift();
    }

    await storage.createSLIMetric({
      metricType: 'latency',
      value: latencyMs,
      additionalData: { timestamp: new Date() },
    });

    // Check for SLI threshold breaches
    const reading: SLIReading = {
      metric: 'api_latency_p95',
      value: this.calculateP95Latency(),
      timestamp: new Date(),
    };
    alertManager.evaluateSLIs([reading]);
  }

  async recordUploadResult(success: boolean): Promise<void> {
    this.uploadResults.push(success);
    
    // Keep only last 100 results for real-time success rate
    if (this.uploadResults.length > 100) {
      this.uploadResults.shift();
    }

    const successRate = this.calculateSuccessRate();
    await storage.createSLIMetric({
      metricType: 'success_rate',
      value: successRate,
      additionalData: { 
        success,
        totalRequests: this.uploadResults.length,
        successfulRequests: this.uploadResults.filter(r => r).length,
      },
    });

    // Check for SLI threshold breaches
    const reading: SLIReading = {
      metric: 'success_rate',
      value: successRate,
      timestamp: new Date(),
    };
    alertManager.evaluateSLIs([reading]);
  }

  async recordThreatDetection(): Promise<void> {
    this.threatCount++;
    
    await storage.createSLIMetric({
      metricType: 'threat_count',
      value: this.threatCount,
      additionalData: { detectedAt: new Date() },
    });
  }

  async recordScanTime(scanTimeMs: number): Promise<void> {
    await storage.createSLIMetric({
      metricType: 'scan_response_time',
      value: scanTimeMs,
      additionalData: { timestamp: new Date() },
    });

    // Check for scan time threshold breaches
    const reading: SLIReading = {
      metric: 'scan_response_time',
      value: scanTimeMs,
      timestamp: new Date(),
    };
    alertManager.evaluateSLIs([reading]);
  }

  async recordDowntimeStart(): Promise<void> {
    this.downtimeStart = new Date();
  }

  async recordDowntimeEnd(): Promise<void> {
    if (this.downtimeStart) {
      const downtime = Date.now() - this.downtimeStart.getTime();
      this.totalDowntime += downtime;
      this.downtimeStart = null;

      const uptime = this.calculateUptime();
      await storage.createSLIMetric({
        metricType: 'uptime',
        value: uptime,
        additionalData: { 
          downtimeMs: downtime,
          totalDowntimeMs: this.totalDowntime,
        },
      });
    }
  }

  calculateP95Latency(): number {
    if (this.latencyMeasurements.length === 0) return 0;
    
    const sorted = [...this.latencyMeasurements].sort((a, b) => a - b);
    const p95Index = Math.floor(sorted.length * 0.95);
    return sorted[p95Index] || 0;
  }

  calculateSuccessRate(): number {
    if (this.uploadResults.length === 0) return 100;
    
    const successful = this.uploadResults.filter(r => r).length;
    return (successful / this.uploadResults.length) * 100;
  }

  calculateUptime(): number {
    const totalTime = Date.now() - this.startTime.getTime();
    const activeTime = totalTime - this.totalDowntime;
    return (activeTime / totalTime) * 100;
  }

  async getCurrentSnapshot(): Promise<SLISnapshot> {
    const stats = await storage.getUploadStats(1); // Last hour
    
    return {
      timestamp: new Date(),
      apiLatencyP95: this.calculateP95Latency(),
      successRate: this.calculateSuccessRate(),
      uptime: this.calculateUptime(),
      threatsDetected: this.threatCount,
      uploadVolume: stats.total,
    };
  }

  async getHistoricalData(hours: number = 24): Promise<SLISnapshot[]> {
    const latencyMetrics = await storage.getSLIMetrics('latency', hours);
    const successMetrics = await storage.getSLIMetrics('success_rate', hours);
    const uptimeMetrics = await storage.getSLIMetrics('uptime', hours);
    const threatMetrics = await storage.getSLIMetrics('threat_count', hours);

    // Group metrics by hour
    const hourlyData = new Map<string, Partial<SLISnapshot>>();
    
    const processMetrics = (metrics: any[], field: keyof SLISnapshot) => {
      metrics.forEach(metric => {
        const hour = new Date(metric.timestamp).toISOString().slice(0, 13);
        if (!hourlyData.has(hour)) {
          hourlyData.set(hour, { timestamp: new Date(hour + ':00:00.000Z') });
        }
        hourlyData.get(hour)![field] = metric.value as any;
      });
    };

    processMetrics(latencyMetrics, 'apiLatencyP95');
    processMetrics(successMetrics, 'successRate');
    processMetrics(uptimeMetrics, 'uptime');
    processMetrics(threatMetrics, 'threatsDetected');

    // Fill in missing data and convert to array
    return Array.from(hourlyData.values())
      .map(data => ({
        timestamp: data.timestamp!,
        apiLatencyP95: data.apiLatencyP95 || 0,
        successRate: data.successRate || 100,
        uptime: data.uptime || 99.9,
        threatsDetected: data.threatsDetected || 0,
        uploadVolume: 0, // Would need to calculate from upload stats
      }))
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  reset(): void {
    this.latencyMeasurements = [];
    this.uploadResults = [];
    this.threatCount = 0;
    this.startTime = new Date();
    this.downtimeStart = null;
    this.totalDowntime = 0;
  }
}

export const sliTracker = new SLITracker();
