import { type User, type InsertUser, type UploadedFile, type InsertFile, type SLIMetric, type InsertSLIMetric, type PerformanceEvent, type InsertPerformanceEvent } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // File methods
  getFile(id: string): Promise<UploadedFile | undefined>;
  createFile(file: InsertFile): Promise<UploadedFile>;
  updateFileStatus(id: string, scanStatus: string, scanResults?: any): Promise<UploadedFile | undefined>;
  getRecentFiles(limit?: number): Promise<UploadedFile[]>;
  getFilesByDateRange(startDate: Date, endDate: Date): Promise<UploadedFile[]>;
  
  // SLI Metrics methods
  createSLIMetric(metric: InsertSLIMetric): Promise<SLIMetric>;
  getSLIMetrics(metricType?: string, hours?: number): Promise<SLIMetric[]>;
  getLatestSLIMetrics(): Promise<{ [metricType: string]: SLIMetric }>;
  
  // Performance Events methods
  createPerformanceEvent(event: InsertPerformanceEvent): Promise<PerformanceEvent>;
  getPerformanceEvents(hours?: number): Promise<PerformanceEvent[]>;
  
  // Analytics methods
  getUploadStats(hours?: number): Promise<{
    total: number;
    successful: number;
    failed: number;
    threatsBlocked: number;
  }>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private files: Map<string, UploadedFile>;
  private sliMetrics: SLIMetric[];
  private performanceEvents: PerformanceEvent[];

  constructor() {
    this.users = new Map();
    this.files = new Map();
    this.sliMetrics = [];
    this.performanceEvents = [];
  }



  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getFile(id: string): Promise<UploadedFile | undefined> {
    return this.files.get(id);
  }

  async createFile(insertFile: InsertFile): Promise<UploadedFile> {
    const id = randomUUID();
    const file: UploadedFile = {
      ...insertFile,
      id,
      uploadedAt: new Date(),
      scanStatus: "pending",
      scanResults: null,
      uploadStatus: "success",
    };
    this.files.set(id, file);
    return file;
  }

  async updateFileStatus(id: string, scanStatus: string, scanResults?: any): Promise<UploadedFile | undefined> {
    const file = this.files.get(id);
    if (file) {
      file.scanStatus = scanStatus;
      file.scanResults = scanResults;
      this.files.set(id, file);
    }
    return file;
  }

  async getRecentFiles(limit: number = 10): Promise<UploadedFile[]> {
    return Array.from(this.files.values())
      .sort((a, b) => b.uploadedAt!.getTime() - a.uploadedAt!.getTime())
      .slice(0, limit);
  }

  async getFilesByDateRange(startDate: Date, endDate: Date): Promise<UploadedFile[]> {
    return Array.from(this.files.values()).filter(
      file => file.uploadedAt! >= startDate && file.uploadedAt! <= endDate
    );
  }

  async createSLIMetric(insertMetric: InsertSLIMetric): Promise<SLIMetric> {
    const metric: SLIMetric = {
      ...insertMetric,
      id: randomUUID(),
      timestamp: new Date(),
      additionalData: insertMetric.additionalData || null,
    };
    this.sliMetrics.push(metric);
    return metric;
  }

  async getSLIMetrics(metricType?: string, hours: number = 24): Promise<SLIMetric[]> {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    let metrics = this.sliMetrics.filter(m => m.timestamp! >= cutoff);
    
    if (metricType) {
      metrics = metrics.filter(m => m.metricType === metricType);
    }
    
    return metrics.sort((a, b) => b.timestamp!.getTime() - a.timestamp!.getTime());
  }

  async getLatestSLIMetrics(): Promise<{ [metricType: string]: SLIMetric }> {
    const latest: { [metricType: string]: SLIMetric } = {};
    const metricTypes = ['latency', 'success_rate', 'uptime', 'threat_count'];
    
    for (const type of metricTypes) {
      const metrics = this.sliMetrics
        .filter(m => m.metricType === type)
        .sort((a, b) => b.timestamp!.getTime() - a.timestamp!.getTime());
      
      if (metrics.length > 0) {
        latest[type] = metrics[0];
      }
    }
    
    return latest;
  }

  async createPerformanceEvent(insertEvent: InsertPerformanceEvent): Promise<PerformanceEvent> {
    const event: PerformanceEvent = {
      ...insertEvent,
      id: randomUUID(),
      endTime: insertEvent.endTime || null,
      impact: insertEvent.impact || null,
    };
    this.performanceEvents.push(event);
    return event;
  }

  async getPerformanceEvents(hours: number = 24): Promise<PerformanceEvent[]> {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    return this.performanceEvents.filter(e => e.startTime >= cutoff);
  }

  async getUploadStats(hours: number = 24): Promise<{
    total: number;
    successful: number;
    failed: number;
    threatsBlocked: number;
  }> {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    const recentFiles = Array.from(this.files.values()).filter(
      file => file.uploadedAt! >= cutoff
    );

    const successful = recentFiles.filter(f => f.uploadStatus === "success").length;
    const failed = recentFiles.filter(f => f.uploadStatus === "failed").length;
    const threatsBlocked = recentFiles.filter(f => f.scanStatus === "malicious").length;

    return {
      total: recentFiles.length,
      successful,
      failed,
      threatsBlocked,
    };
  }
}

export const storage = new MemStorage();
