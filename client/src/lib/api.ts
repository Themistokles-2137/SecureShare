import { apiRequest } from "./queryClient";
import { FileUploadResult, SLIMetrics, UploadStats, HistoricalData, AnalysisReport, SystemStatus, UploadFile } from "../types";

export const api = {
  // File upload
  uploadFile: async (file: File): Promise<FileUploadResult> => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Upload failed');
    }
    
    return response.json();
  },

  // Statistics
  getStats: async (hours: number = 24): Promise<{ period: string; uploads: UploadStats; sli: any }> => {
    const response = await apiRequest('GET', `/api/stats?hours=${hours}`);
    return response.json();
  },

  // SLI Metrics
  getCurrentSLI: async (): Promise<SLIMetrics> => {
    const response = await apiRequest('GET', '/api/sli/current');
    return response.json();
  },

  getSLIHistory: async (hours: number = 24): Promise<{ period: string; data: HistoricalData[] }> => {
    const response = await apiRequest('GET', `/api/sli/history?hours=${hours}`);
    return response.json();
  },

  // Files
  getRecentFiles: async (limit: number = 10): Promise<{ files: UploadFile[] }> => {
    const response = await apiRequest('GET', `/api/files/recent?limit=${limit}`);
    return response.json();
  },

  // Analysis
  generateAnalysis: async (): Promise<{ success: boolean; message: string }> => {
    const response = await apiRequest('POST', '/api/analysis/generate');
    return response.json();
  },

  getAnalysisReport: async (): Promise<{ report: AnalysisReport; generatedAt: string }> => {
    const response = await apiRequest('GET', '/api/analysis/report');
    return response.json();
  },

  // System
  getSystemStatus: async (): Promise<SystemStatus> => {
    const response = await apiRequest('GET', '/api/system/status');
    return response.json();
  },

  getHealth: async (): Promise<{ status: string; uptime: number; successRate: number; timestamp: string }> => {
    const response = await apiRequest('GET', '/api/health');
    return response.json();
  },

  // Uploads
  getUploads: async (limit: number = 50): Promise<{ uploads: UploadFile[] }> => {
    const response = await apiRequest('GET', `/api/uploads?limit=${limit}`);
    return response.json();
  },
};
