import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Play, Loader2, CheckCircle, AlertTriangle, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function AnalysisSection() {
  const [isAnalysisRunning, setIsAnalysisRunning] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: analysisData, isLoading } = useQuery({
    queryKey: ['/api/analysis/report'],
    queryFn: () => api.getAnalysisReport(),
    enabled: !isAnalysisRunning,
  });

  const generateAnalysisMutation = useMutation({
    mutationFn: () => api.generateAnalysis(),
    onSuccess: () => {
      toast({
        title: "Analysis Started",
        description: "Historical data generation has been initiated.",
      });
      
      // Simulate analysis completion after a delay
      setTimeout(() => {
        setIsAnalysisRunning(false);
        queryClient.invalidateQueries({ queryKey: ['/api/analysis/report'] });
      }, 5000);
    },
    onError: (error) => {
      setIsAnalysisRunning(false);
      toast({
        title: "Analysis Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const runAnalysis = () => {
    setIsAnalysisRunning(true);
    generateAnalysisMutation.mutate();
  };

  const getAchievabilityBadge = (achievable: boolean) => {
    return (
      <Badge 
        variant={achievable ? "default" : "secondary"}
        className={cn(
          "text-xs",
          achievable 
            ? "bg-green-100 text-green-800 hover:bg-green-200" 
            : "bg-orange-100 text-orange-800 hover:bg-orange-200"
        )}
      >
        {achievable ? "Achievable" : "Challenging"}
      </Badge>
    );
  };

  const getRecommendationIcon = (recommendation: string) => {
    if (recommendation.includes("exceed") || recommendation.includes("tighten")) {
      return <CheckCircle className="h-4 w-4 text-green-600" />;
    }
    if (recommendation.includes("challenging") || recommendation.includes("Consider")) {
      return <AlertTriangle className="h-4 w-4 text-orange-600" />;
    }
    return <Info className="h-4 w-4 text-blue-600" />;
  };

  const getRecommendationColor = (recommendation: string) => {
    if (recommendation.includes("exceed") || recommendation.includes("tighten")) {
      return "border-green-200 bg-green-50";
    }
    if (recommendation.includes("challenging") || recommendation.includes("Consider")) {
      return "border-orange-200 bg-orange-50";
    }
    return "border-blue-200 bg-blue-50";
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">SLA Analysis & Validation</h3>
            <p className="text-sm text-gray-500">Historical performance analysis and SLO recommendations</p>
          </div>
          <Button 
            onClick={runAnalysis}
            disabled={isAnalysisRunning || generateAnalysisMutation.isPending}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isAnalysisRunning || generateAnalysisMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Run Analysis
              </>
            )}
          </Button>
        </div>
        
        {isLoading && !analysisData ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="h-6 bg-gray-200 rounded mb-4"></div>
                <div className="space-y-3">
                  <div className="h-20 bg-gray-200 rounded"></div>
                  <div className="h-20 bg-gray-200 rounded"></div>
                  <div className="h-20 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Proposed SLOs */}
            <div className="space-y-4">
              <h4 className="text-lg font-medium text-gray-900">Proposed SLOs</h4>
              
              <div className="space-y-3">
                <div className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">File Scan Response Time</span>
                    {getAchievabilityBadge(analysisData?.report.proposedSLOs.scanResponseTime.achievable ?? true)}
                  </div>
                  <p className="text-xs text-gray-500 mb-1">
                    Target: &lt; {analysisData?.report.proposedSLOs.scanResponseTime.target || 500}ms for 95% of files
                  </p>
                  <p className="text-xs text-gray-600">
                    Current P95: <span className="font-medium">
                      {analysisData?.report.proposedSLOs.scanResponseTime.current?.toFixed(0) || 247}ms
                    </span>
                  </p>
                </div>
                
                <div className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">System Uptime</span>
                    {getAchievabilityBadge(analysisData?.report.proposedSLOs.uptime.achievable ?? false)}
                  </div>
                  <p className="text-xs text-gray-500 mb-1">
                    Target: &gt; {analysisData?.report.proposedSLOs.uptime.target || 99.9}%
                  </p>
                  <p className="text-xs text-gray-600">
                    Historical average: <span className="font-medium">
                      {analysisData?.report.proposedSLOs.uptime.current?.toFixed(2) || 99.87}%
                    </span>
                  </p>
                </div>
                
                <div className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Upload Success Rate</span>
                    {getAchievabilityBadge(analysisData?.report.proposedSLOs.successRate.achievable ?? true)}
                  </div>
                  <p className="text-xs text-gray-500 mb-1">
                    Target: &gt; {analysisData?.report.proposedSLOs.successRate.target || 99}%
                  </p>
                  <p className="text-xs text-gray-600">
                    Current rate: <span className="font-medium">
                      {analysisData?.report.proposedSLOs.successRate.current?.toFixed(1) || 99.2}%
                    </span>
                  </p>
                </div>
              </div>
            </div>
            
            {/* Historical Analysis */}
            <div className="space-y-4">
              <h4 className="text-lg font-medium text-gray-900">Historical Performance</h4>
              
              <div className="space-y-3">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h5 className="text-sm font-medium text-gray-700 mb-3">Performance Events</h5>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Code Deployments</span>
                      <span className="font-medium">
                        {analysisData?.report.historicalAnalysis.deploymentImpact?.toFixed(2) || -0.12}% uptime
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Traffic Spikes</span>
                      <span className="font-medium">
                        +{analysisData?.report.historicalAnalysis.trafficImpact?.toFixed(0) || 15}ms latency
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">External Events</span>
                      <span className="font-medium">
                        {analysisData?.report.historicalAnalysis.externalImpact?.toFixed(2) || -0.03}% uptime
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Simulation Results</h5>
                  <p className="text-xs text-gray-600 mb-2">Based on 2-year historical simulation:</p>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>P95 Response Time:</span>
                      <span className="font-medium">
                        {analysisData?.report.simulationResults.p95ResponseTime?.toFixed(0) || 267}ms
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Average Uptime:</span>
                      <span className="font-medium">
                        {analysisData?.report.simulationResults.averageUptime?.toFixed(2) || 99.87}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Success Rate:</span>
                      <span className="font-medium">
                        {analysisData?.report.simulationResults.successRate?.toFixed(2) || 99.15}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Recommendations */}
            <div className="space-y-4">
              <h4 className="text-lg font-medium text-gray-900">Recommendations</h4>
              
              <div className="space-y-3">
                {analysisData?.report.recommendations?.slice(0, 4).map((recommendation, index) => (
                  <div 
                    key={index}
                    className={cn(
                      "p-4 border-l-4 rounded-r-lg",
                      getRecommendationColor(recommendation)
                    )}
                  >
                    <div className="flex items-start space-x-2">
                      {getRecommendationIcon(recommendation)}
                      <p className="text-xs text-gray-700 leading-relaxed">{recommendation}</p>
                    </div>
                  </div>
                )) || [
                  <div key="default" className="p-4 border-l-4 border-blue-200 bg-blue-50 rounded-r-lg">
                    <div className="flex items-start space-x-2">
                      <Info className="h-4 w-4 text-blue-600 mt-0.5" />
                      <p className="text-xs text-gray-700">Run analysis to get detailed recommendations for your SLOs.</p>
                    </div>
                  </div>
                ]}
                
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Next Steps</h5>
                  <ul className="text-xs text-gray-600 space-y-1">
                    <li>• Implement automated SLO alerting</li>
                    <li>• Set up error budget tracking</li>
                    <li>• Schedule quarterly SLA reviews</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
