import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { upload, validateFile, generateSecureFilename } from "./services/fileUpload";
import { malwareScanner } from "./services/malwareScanner";
import { sliTracker } from "./services/sliTracker";
import { analysisEngine } from "./services/analysisEngine";
import { insertFileSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // File upload endpoint
  app.post("/api/upload", upload.single('file'), async (req, res) => {
    const startTime = Date.now();
    
    try {
      if (!req.file) {
        await sliTracker.recordUploadResult(false);
        return res.status(400).json({ 
          success: false, 
          error: "No file provided" 
        });
      }

      // Validate file
      const validation = validateFile(req.file);
      if (!validation.isValid) {
        await sliTracker.recordUploadResult(false);
        return res.status(400).json({ 
          success: false, 
          error: validation.error 
        });
      }

      // Generate secure filename and store file metadata
      const secureFilename = generateSecureFilename(req.file.originalname);
      const fileData = {
        filename: secureFilename,
        originalName: req.file.originalname,
        fileSize: req.file.size,
        fileType: req.file.mimetype,
      };

      const validatedData = insertFileSchema.parse(fileData);
      const storedFile = await storage.createFile(validatedData);

      // Start malware scan
      const scanResult = await malwareScanner.scanFile(
        req.file.buffer,
        req.file.originalname,
        storedFile.id
      );

      // Update file with scan results
      await storage.updateFileStatus(
        storedFile.id,
        scanResult.status,
        {
          scanTime: scanResult.scanTime,
          threats: scanResult.threats,
          confidence: scanResult.confidence,
          scanDetails: scanResult.scanDetails,
        }
      );

      // Record SLI metrics
      const totalTime = Date.now() - startTime;
      await sliTracker.recordLatency(totalTime);
      await sliTracker.recordUploadResult(true);

      if (scanResult.status === 'malicious') {
        await sliTracker.recordThreatDetection();
      }

      // Return result
      res.json({
        success: true,
        file: {
          id: storedFile.id,
          originalName: storedFile.originalName,
          size: storedFile.fileSize,
          uploadedAt: storedFile.uploadedAt,
        },
        scanResults: {
          status: scanResult.status,
          scanTime: scanResult.scanTime,
          threats: scanResult.threats,
          confidence: scanResult.confidence,
        },
      });

    } catch (error) {
      const totalTime = Date.now() - startTime;
      await sliTracker.recordLatency(totalTime);
      await sliTracker.recordUploadResult(false);

      console.error('Upload error:', error);
      res.status(500).json({ 
        success: false, 
        error: error instanceof Error ? error.message : "Internal server error" 
      });
    }
  });

  // Get upload statistics
  app.get("/api/stats", async (req, res) => {
    try {
      const hours = parseInt(req.query.hours as string) || 24;
      const stats = await storage.getUploadStats(hours);
      const snapshot = await sliTracker.getCurrentSnapshot();

      res.json({
        period: `${hours} hours`,
        uploads: stats,
        sli: snapshot,
      });
    } catch (error) {
      console.error('Stats error:', error);
      res.status(500).json({ error: "Failed to fetch statistics" });
    }
  });

  // Get SLI metrics for dashboard
  app.get("/api/sli/current", async (req, res) => {
    try {
      const snapshot = await sliTracker.getCurrentSnapshot();
      const latest = await storage.getLatestSLIMetrics();
      
      // Calculate changes (mock for now - in real app would compare with previous period)
      const changes = {
        latencyChange: -12, // ms
        successRateChange: 0.3, // %
        threatChange: 5, // count
      };

      res.json({
        current: snapshot,
        latest: latest,
        changes: changes,
      });
    } catch (error) {
      console.error('SLI current error:', error);
      res.status(500).json({ error: "Failed to fetch current SLI data" });
    }
  });

  // Get historical SLI data for charts
  app.get("/api/sli/history", async (req, res) => {
    try {
      const hours = parseInt(req.query.hours as string) || 24;
      const historicalData = await sliTracker.getHistoricalData(hours);

      res.json({
        period: `${hours} hours`,
        data: historicalData,
      });
    } catch (error) {
      console.error('SLI history error:', error);
      res.status(500).json({ error: "Failed to fetch historical SLI data" });
    }
  });

  // Get recent files
  app.get("/api/files/recent", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const files = await storage.getRecentFiles(limit);

      res.json({
        files: files.map(file => ({
          id: file.id,
          originalName: file.originalName,
          size: file.fileSize,
          type: file.fileType,
          uploadedAt: file.uploadedAt,
          scanStatus: file.scanStatus,
          scanResults: file.scanResults,
        })),
      });
    } catch (error) {
      console.error('Recent files error:', error);
      res.status(500).json({ error: "Failed to fetch recent files" });
    }
  });

  // Generate and run analysis
  app.post("/api/analysis/generate", async (req, res) => {
    try {
      // Generate historical simulation data
      await analysisEngine.generateHistoricalData();
      
      res.json({ 
        success: true, 
        message: "Historical data generation started" 
      });
    } catch (error) {
      console.error('Analysis generation error:', error);
      res.status(500).json({ error: "Failed to generate analysis data" });
    }
  });

  // Get analysis report
  app.get("/api/analysis/report", async (req, res) => {
    try {
      const report = await analysisEngine.generateAnalysisReport();
      
      res.json({
        report,
        generatedAt: new Date(),
      });
    } catch (error) {
      console.error('Analysis report error:', error);
      res.status(500).json({ error: "Failed to generate analysis report" });
    }
  });

  // Alert management endpoints
  app.get('/api/alerts/active', async (req, res) => {
    try {
      const { alertManager } = await import('./services/alertManager.js');
      const alerts = alertManager.getActiveAlerts();
      res.json({ alerts });
    } catch (error) {
      console.error('Error fetching active alerts:', error);
      res.json({ alerts: [] }); // Return empty array instead of error
    }
  });

  app.get('/api/alerts/recent-actions', async (req, res) => {
    try {
      const { alertManager } = await import('./services/alertManager.js');
      const limit = parseInt(req.query.limit as string) || 10;
      const actions = alertManager.getRecentActions(limit);
      res.json({ actions });
    } catch (error) {
      console.error('Error fetching recent actions:', error);
      res.json({ actions: [] }); // Return empty array instead of error
    }
  });

  app.get('/api/system/state', async (req, res) => {
    try {
      const { alertManager } = await import('./services/alertManager.js');
      const systemState = alertManager.getSystemState();
      const errorBudget = alertManager.checkErrorBudget();
      res.json({ 
        ...systemState,
        errorBudget,
        sloLimits: {
          apiLatencyP95: { target: 200, warning: 400, critical: 800 },
          successRate: { target: 99.5, warning: 98.0, critical: 95.0 },
          uptime: { target: 99.9, warning: 99.5, critical: 99.0 },
          scanResponseTime: { target: 80, warning: 150, critical: 300 },
        }
      });
    } catch (error) {
      console.error('Error fetching system state:', error);
      res.json({ 
        circuitBreakerEnabled: false,
        fallbackModeEnabled: false,
        scanDepthReduced: false,
        errorBudget: { exhausted: false, usedPercent: 0 },
        sloLimits: {
          apiLatencyP95: { target: 200, warning: 400, critical: 800 },
          successRate: { target: 99.5, warning: 98.0, critical: 95.0 },
          uptime: { target: 99.9, warning: 99.5, critical: 99.0 },
          scanResponseTime: { target: 80, warning: 150, critical: 300 },
        }
      });
    }
  });

  app.post('/api/alerts/:alertId/resolve', async (req, res) => {
    try {
      const { alertManager } = await import('./services/alertManager.js');
      const { alertId } = req.params;
      const resolved = alertManager.resolveAlert(alertId);
      
      if (resolved) {
        res.json({ success: true, message: 'Alert resolved' });
      } else {
        res.status(404).json({ error: 'Alert not found' });
      }
    } catch (error) {
      console.error('Error resolving alert:', error);
      res.status(500).json({ error: 'Failed to resolve alert' });
    }
  });

  // Uploads endpoint
  app.get('/api/uploads', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const files = storage.getAllFiles().slice(0, limit);
      res.json({ uploads: files });
    } catch (error) {
      console.error('Error fetching uploads:', error);
      res.json({ uploads: [] });
    }
  });

  // Health check endpoint
  app.get("/api/health", async (req, res) => {
    try {
      const snapshot = await sliTracker.getCurrentSnapshot();
      const isHealthy = snapshot.uptime > 99.0 && snapshot.successRate > 95.0;
      
      res.status(isHealthy ? 200 : 503).json({
        status: isHealthy ? "healthy" : "degraded",
        uptime: snapshot.uptime,
        successRate: snapshot.successRate,
        timestamp: new Date(),
      });
    } catch (error) {
      res.status(500).json({ 
        status: "error", 
        error: "Health check failed" 
      });
    }
  });

  // System status endpoint for real-time monitoring
  app.get("/api/system/status", async (req, res) => {
    try {
      const snapshot = await sliTracker.getCurrentSnapshot();
      const activeScans = malwareScanner.getActiveScans();
      
      res.json({
        status: "operational",
        services: {
          upload: "online",
          scanner: "online",
          database: "online",
        },
        metrics: snapshot,
        activeScans: activeScans.length,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('System status error:', error);
      res.status(500).json({ 
        status: "error",
        error: "Failed to fetch system status" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
