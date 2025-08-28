import { useState } from "react";
import { useLocation } from "wouter";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import FileUpload from "@/components/FileUpload";
import SLIMetrics from "@/components/SLIMetrics";
import PerformanceCharts from "@/components/PerformanceCharts";
import AnalysisSection from "@/components/AnalysisSection";
import { AlertsPanel } from "@/components/AlertsPanel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { CheckCircle, XCircle, Shield, TrendingUp, Clock, Upload, History } from "lucide-react";

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [location] = useLocation();

  const { data: stats } = useQuery({
    queryKey: ['/api/stats'],
    queryFn: () => api.getStats(24),
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: systemStatus } = useQuery({
    queryKey: ['/api/system/status'],
    queryFn: () => api.getSystemStatus(),
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  const { data: uploadHistory } = useQuery({
    queryKey: ['/api/uploads'],
    queryFn: () => api.getUploads(),
    refetchInterval: 10000,
  });

  const getCurrentSection = () => {
    switch (location) {
      case '/dashboard':
        return 'overview';
      case '/history':
        return 'history';
      case '/sli-metrics':
        return 'sli';
      case '/performance':
        return 'performance';
      case '/alerts':
        return 'alerts';
      default:
        return 'upload';
    }
  };

  const renderUploadHistorySection = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-semibold text-gray-900">Upload History</h3>
        <p className="text-sm text-gray-500">Recent file uploads and scan results</p>
      </div>
      
      <Card>
        <CardContent className="p-6">
          {!uploadHistory?.uploads || uploadHistory.uploads.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Upload className="w-12 h-12 mx-auto mb-3 text-gray-400" />
              <p>No files uploaded yet. Upload your first file to see results here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {uploadHistory.uploads.map((upload: any) => (
                <div key={upload.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      {upload.status === 'clean' && <CheckCircle className="w-5 h-5 text-green-600" />}
                      {upload.status === 'malicious' && <XCircle className="w-5 h-5 text-red-600" />}
                      {upload.status === 'unknown' && <Shield className="w-5 h-5 text-yellow-600" />}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{upload.originalName}</p>
                      <p className="text-sm text-gray-500">
                        {(upload.fileSize / (1024 * 1024)).toFixed(2)} MB • {upload.fileType}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                      {upload.status === 'clean' && 'Clean'}
                      {upload.status === 'malicious' && 'Threat Detected'}
                      {upload.status === 'unknown' && 'Unknown'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {upload.scanResults?.scanTime}ms scan
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(upload.uploadedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="flex h-screen bg-background">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      <main className="flex-1 overflow-auto">
        <TopBar 
          onMenuClick={() => setSidebarOpen(true)}
          systemStatus={systemStatus?.status || "unknown"}
        />
        
        <div className="p-6 space-y-6">
          {getCurrentSection() === 'upload' && (
            <>
              {/* Upload Section */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2">
                  <FileUpload />
                </div>
                
                {/* Quick Stats Card */}
                <div className="space-y-6">
                  <Card>
                    <CardContent className="p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Today's Summary</h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                              <CheckCircle className="h-5 w-5 text-green-600" />
                            </div>
                            <div>
                              <p className="text-sm text-gray-500">Files Uploaded</p>
                              <p className="text-lg font-semibold text-gray-900">
                                {stats?.uploads.total || 0}
                              </p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                              <Shield className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <p className="text-sm text-gray-500">Clean Files</p>
                              <p className="text-lg font-semibold text-gray-900">
                                {stats?.uploads.successful || 0}
                              </p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                              <XCircle className="h-5 w-5 text-red-600" />
                            </div>
                            <div>
                              <p className="text-sm text-gray-500">Threats Blocked</p>
                              <p className="text-lg font-semibold text-gray-900">
                                {stats?.uploads.threatsBlocked || 0}
                              </p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="pt-3 border-t border-gray-200">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700">Success Rate</span>
                            <span className="text-sm font-semibold text-green-600">
                              {stats?.uploads.total && stats.uploads.total > 0 
                                ? ((stats.uploads.successful / stats.uploads.total) * 100).toFixed(1)
                                : '100.0'
                              }%
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </>
          )}

          {getCurrentSection() === 'overview' && (
            <>
              {/* SRE Dashboard */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900">SRE Monitoring Dashboard</h3>
                    <p className="text-sm text-gray-500">Real-time Service Level Indicators and performance metrics</p>
                  </div>
                </div>
                
                <SLIMetrics />
                <PerformanceCharts />
              </div>
              
              {/* Analysis Section */}
              <AnalysisSection />
            </>
          )}

          {getCurrentSection() === 'history' && renderUploadHistorySection()}

          {getCurrentSection() === 'sli' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">SLI Metrics</h3>
                <p className="text-sm text-gray-500">Service Level Indicators monitoring</p>
              </div>
              <SLIMetrics />
            </div>
          )}

          {getCurrentSection() === 'performance' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">Performance Analysis</h3>
                <p className="text-sm text-gray-500">System performance metrics and trends</p>
              </div>
              <PerformanceCharts />
            </div>
          )}

          {getCurrentSection() === 'alerts' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">SLO Management & Alerts</h3>
                  <p className="text-sm text-gray-500">Automated threshold monitoring with breach detection and response</p>
                </div>
              </div>
              
              <AlertsPanel />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
