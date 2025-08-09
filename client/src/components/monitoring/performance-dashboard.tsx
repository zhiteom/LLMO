import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";
import { useWebSocket } from "@/hooks/use-websocket";

export default function PerformanceDashboard() {
  const [systemMetrics, setSystemMetrics] = useState({
    cpuUsage: 34,
    memoryUsage: 16.2,
    gpuUsage: 67,
    gpuMemory: 6.2,
    tokensPerSecond: 47.3,
    queueLength: 3,
    activeConnections: 3,
  });

  const [metricsHistory, setMetricsHistory] = useState<any[]>([]);

  const { data: models } = useQuery({
    queryKey: ["/api/models"],
  });

  const { data: historicalMetrics } = useQuery({
    queryKey: ["/api/metrics"],
  });

  const { lastMessage } = useWebSocket("/ws");

  useEffect(() => {
    if (lastMessage) {
      try {
        const data = JSON.parse(lastMessage.data);
        if (data.type === "metrics_update") {
          const newMetrics = {
            ...data.data,
            timestamp: new Date().toLocaleTimeString(),
          };
          
          setSystemMetrics(newMetrics);
          setMetricsHistory(prev => {
            const updated = [...prev, newMetrics].slice(-50); // Keep last 50 points
            return updated;
          });
        }
      } catch (error) {
        console.error("Error parsing WebSocket message:", error);
      }
    }
  }, [lastMessage]);

  useEffect(() => {
    if (historicalMetrics) {
      const formattedHistory = historicalMetrics.slice(0, 50).map((metric: any) => ({
        ...metric,
        timestamp: new Date(metric.timestamp).toLocaleTimeString(),
      }));
      setMetricsHistory(formattedHistory);
    }
  }, [historicalMetrics]);

  const activeModel = models?.find((model: any) => model.isActive);

  const systemCards = [
    {
      title: "GPU Memory",
      value: `${systemMetrics.gpuMemory.toFixed(1)} GB`,
      subtitle: "of 24.0 GB",
      progress: (systemMetrics.gpuMemory / 24.0) * 100,
      icon: "fas fa-memory",
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/20",
    },
    {
      title: "CPU Usage",
      value: `${Math.round(systemMetrics.cpuUsage)}%`,
      subtitle: "16 cores",
      progress: systemMetrics.cpuUsage,
      icon: "fas fa-microchip",
      color: "text-blue-500",
      bgColor: "bg-blue-500/20",
    },
    {
      title: "Tokens/sec",
      value: systemMetrics.tokensPerSecond.toFixed(1),
      subtitle: "+5.2% from avg",
      icon: "fas fa-tachometer-alt",
      color: "text-purple-500",
      bgColor: "bg-purple-500/20",
    },
    {
      title: "Queue Length",
      value: systemMetrics.queueLength.toString(),
      subtitle: "requests",
      icon: "fas fa-list",
      color: "text-amber-500",
      bgColor: "bg-amber-500/20",
    },
  ];

  const systemInfo = {
    hardware: {
      "GPU": "RTX 4090",
      "CPU": "AMD Ryzen 9 7950X",
      "RAM": "64 GB DDR5",
      "Storage": "2TB NVMe SSD",
    },
    software: {
      "Python": "3.11.7",
      "CUDA": "12.1",
      "llama-cpp": "0.2.27",
      "Backend": activeModel?.backend || "None",
    },
    performance: {
      "Avg. Tokens/sec": "42.1",
      "Peak Tokens/sec": "68.7",
      "Uptime": "2d 14h 32m",
      "Requests": "1,247",
    },
  };

  return (
    <div className="h-full p-6 overflow-y-auto" data-testid="performance-dashboard">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-foreground mb-2">Performance Monitoring</h2>
          <p className="text-muted-foreground">Real-time system and model performance metrics</p>
        </div>

        {/* System Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {systemCards.map((card, index) => (
            <Card key={index} className="border-border">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-muted-foreground text-sm">{card.title}</p>
                    <p className="text-2xl font-bold text-foreground" data-testid={`metric-${index}`}>
                      {card.value}
                    </p>
                    {card.subtitle && (
                      <p className="text-xs text-muted-foreground">{card.subtitle}</p>
                    )}
                  </div>
                  <div className={`w-12 h-12 ${card.bgColor} rounded-lg flex items-center justify-center`}>
                    <i className={`${card.icon} ${card.color}`}></i>
                  </div>
                </div>
                {card.progress !== undefined && (
                  <div className="mt-4">
                    <Progress value={card.progress} className="h-2" />
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Token Rate Chart */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-foreground">
                Token Generation Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                {metricsHistory.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={metricsHistory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis 
                        dataKey="timestamp" 
                        stroke="#9CA3AF"
                        fontSize={12}
                      />
                      <YAxis 
                        stroke="#9CA3AF"
                        fontSize={12}
                      />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: "#1F2937",
                          border: "1px solid #374151",
                          borderRadius: "6px",
                          color: "#F9FAFB"
                        }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="tokensPerSecond" 
                        stroke="#3B82F6" 
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full bg-muted rounded-lg flex items-center justify-center border border-border">
                    <div className="text-center">
                      <i className="fas fa-chart-line text-4xl text-muted-foreground mb-4"></i>
                      <p className="text-muted-foreground">Loading performance data...</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Memory Usage Chart */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-foreground">
                Memory Usage Over Time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                {metricsHistory.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={metricsHistory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis 
                        dataKey="timestamp" 
                        stroke="#9CA3AF"
                        fontSize={12}
                      />
                      <YAxis 
                        stroke="#9CA3AF"
                        fontSize={12}
                      />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: "#1F2937",
                          border: "1px solid #374151",
                          borderRadius: "6px",
                          color: "#F9FAFB"
                        }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="gpuMemory" 
                        stroke="#10B981" 
                        fill="#10B981"
                        fillOpacity={0.3}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full bg-muted rounded-lg flex items-center justify-center border border-border">
                    <div className="text-center">
                      <i className="fas fa-chart-area text-4xl text-muted-foreground mb-4"></i>
                      <p className="text-muted-foreground">Loading memory data...</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* System Information */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-foreground">
              System Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Object.entries(systemInfo).map(([category, items]) => (
                <div key={category}>
                  <h4 className="font-medium text-foreground mb-3 capitalize">{category}</h4>
                  <div className="space-y-2 text-sm">
                    {Object.entries(items).map(([key, value]) => (
                      <div key={key} className="flex justify-between">
                        <span className="text-muted-foreground">{key}:</span>
                        <span className="text-foreground" data-testid={`system-${category}-${key}`}>
                          {value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
