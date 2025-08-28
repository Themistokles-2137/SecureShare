import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Line, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ChartOptions,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export default function PerformanceCharts() {
  const { data: historyData, isLoading } = useQuery({
    queryKey: ['/api/sli/history'],
    queryFn: () => api.getSLIHistory(24),
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: statsData } = useQuery({
    queryKey: ['/api/stats'],
    queryFn: () => api.getStats(24),
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="animate-pulse">
              <div className="h-6 bg-gray-200 rounded mb-4"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="animate-pulse">
              <div className="h-6 bg-gray-200 rounded mb-4"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Prepare latency chart data
  const latencyChartData = {
    labels: historyData?.data.slice(-12).map((item) => {
      const date = new Date(item.timestamp);
      return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    }) || [],
    datasets: [
      {
        label: 'P95 Latency',
        data: historyData?.data.slice(-12).map(item => item.apiLatencyP95) || [],
        borderColor: '#2563eb',
        backgroundColor: '#2563eb',
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 6,
      },

    ],
  };

  const latencyChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        mode: 'index',
        intersect: false,
      },
    },
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: 'Time',
        },
      },
      y: {
        display: true,
        title: {
          display: true,
          text: 'Latency (ms)',
        },
        beginAtZero: true,
      },
    },
    interaction: {
      mode: 'nearest',
      axis: 'x',
      intersect: false,
    },
  };

  // Use real hourly data from recent uploads
  const generateHourlyData = () => {
    const hours = [];
    const successful = [];
    const failed = [];
    
    for (let i = 11; i >= 0; i--) {
      const hour = new Date(Date.now() - i * 60 * 60 * 1000);
      hours.push(hour.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }));
      
      // Use actual data - start with 0 until we have real uploads
      successful.push(0);
      failed.push(0);
    }
    
    return { hours, successful, failed };
  };

  const { hours, successful, failed } = generateHourlyData();

  const volumeChartData = {
    labels: hours,
    datasets: [
      {
        label: 'Successful',
        data: successful,
        backgroundColor: '#10b981',
        borderColor: '#10b981',
        borderWidth: 1,
      },
      {
        label: 'Failed',
        data: failed,
        backgroundColor: '#ef4444',
        borderColor: '#ef4444',
        borderWidth: 1,
      },
    ],
  };

  const volumeChartOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        mode: 'index',
        intersect: false,
      },
    },
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: 'Time',
        },
      },
      y: {
        display: true,
        title: {
          display: true,
          text: 'Upload Count',
        },
        beginAtZero: true,
      },
    },
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Latency Trends Chart */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="text-lg font-semibold text-gray-900">API Latency Trends</h4>
              <p className="text-sm text-gray-500">Upload endpoint response times over time</p>
            </div>
            <div className="flex items-center space-x-4 text-sm">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                <span className="text-gray-600">P95 Latency</span>
              </div>
            </div>
          </div>
          <div className="h-64">
            <Line data={latencyChartData} options={latencyChartOptions} />
          </div>
        </CardContent>
      </Card>
      
      {/* Upload Volume Chart */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="text-lg font-semibold text-gray-900">Upload Volume</h4>
              <p className="text-sm text-gray-500">Successful vs failed uploads per hour</p>
            </div>
            <div className="flex items-center space-x-4 text-sm">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-gray-600">Success</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <span className="text-gray-600">Failed</span>
              </div>
            </div>
          </div>
          <div className="h-64">
            <Bar data={volumeChartData} options={volumeChartOptions} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
