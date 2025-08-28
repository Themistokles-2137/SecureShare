import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, real, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const uploadedFiles = pgTable("uploaded_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  fileSize: integer("file_size").notNull(),
  fileType: text("file_type").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
  scanStatus: text("scan_status").notNull().default("pending"), // pending, scanning, clean, malicious, unknown
  scanResults: jsonb("scan_results"),
  uploadStatus: text("upload_status").notNull().default("success"), // success, failed
});

export const sliMetrics = pgTable("sli_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  timestamp: timestamp("timestamp").defaultNow(),
  metricType: text("metric_type").notNull(), // latency, success_rate, uptime, threat_count
  value: real("value").notNull(),
  additionalData: jsonb("additional_data"),
});

export const performanceEvents = pgTable("performance_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventType: text("event_type").notNull(), // deployment, traffic_spike, external_event
  eventName: text("event_name").notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  impact: jsonb("impact"), // { latency: number, uptime: number, successRate: number }
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertFileSchema = createInsertSchema(uploadedFiles).pick({
  filename: true,
  originalName: true,
  fileSize: true,
  fileType: true,
});

export const insertSLIMetricSchema = createInsertSchema(sliMetrics).pick({
  metricType: true,
  value: true,
  additionalData: true,
});

export const insertPerformanceEventSchema = createInsertSchema(performanceEvents).pick({
  eventType: true,
  eventName: true,
  startTime: true,
  endTime: true,
  impact: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type UploadedFile = typeof uploadedFiles.$inferSelect;
export type InsertFile = z.infer<typeof insertFileSchema>;
export type SLIMetric = typeof sliMetrics.$inferSelect;
export type InsertSLIMetric = z.infer<typeof insertSLIMetricSchema>;
export type PerformanceEvent = typeof performanceEvents.$inferSelect;
export type InsertPerformanceEvent = z.infer<typeof insertPerformanceEventSchema>;

// Additional types for the application
export interface FileUploadResult {
  success: boolean;
  file?: UploadedFile;
  error?: string;
  scanResults?: {
    status: string;
    scanTime: number;
    threats?: string[];
  };
}

export interface SLIDashboard {
  apiLatencyP95: number;
  successRate: number;
  uptime: number;
  threatsDetected: number;
  latencyChange: number;
  successRateChange: number;
  threatChange: number;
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
