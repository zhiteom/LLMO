import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useWebSocket } from "@/hooks/use-websocket";
import { useEffect, useState } from "react";

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const [systemMetrics, setSystemMetrics] = useState({
    gpuMemory: 6.2,
    cpuUsage: 34,
    activeConnections: 3,
    tokensPerSecond: 47.3,
    gpuLayers: 24
  });

  const { data: models } = useQuery({
    queryKey: ["/api/models"],
  });

  const activeModel = models?.find((model: any) => model.isActive);

  // WebSocket connection for real-time updates
  const { lastMessage } = useWebSocket("/ws");

  useEffect(() => {
    if (lastMessage) {
      try {
        const data = JSON.parse(lastMessage.data);
        if (data.type === "metrics_update") {
          setSystemMetrics(prev => ({
            ...prev,
            ...data.data
          }));
        }
      } catch (error) {
        console.error("Error parsing WebSocket message:", error);
      }
    }
  }, [lastMessage]);

  const navigationItems = [
    { id: "chat", label: "Chat Interface", icon: "fas fa-comments" },
    { id: "models", label: "Model Management", icon: "fas fa-server" },
    { id: "code", label: "Code Execution", icon: "fas fa-code" },
    { id: "datasets", label: "Datasets", icon: "fas fa-database" },
    { id: "monitoring", label: "Performance", icon: "fas fa-chart-line" },
    { id: "settings", label: "Settings", icon: "fas fa-cog" },
  ];

  const quickActions = [
    { label: "Switch Model", icon: "fas fa-sync" },
    { label: "Download Model", icon: "fas fa-download" },
    { label: "Import Dataset", icon: "fas fa-upload" },
  ];

  return (
    <div className="w-64 bg-surface border-r border-border flex flex-col" data-testid="sidebar">
      {/* Logo and Title */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
            <i className="fas fa-brain text-white text-sm"></i>
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">LLM Runner</h1>
            <p className="text-xs text-muted-foreground">Multi-Modal AI Platform</p>
          </div>
        </div>
      </div>

      {/* Model Status Card */}
      <div className="p-4 border-b border-border">
        <div className="bg-muted rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-muted-foreground">Current Model</span>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-emerald-400">Online</span>
            </div>
          </div>
          <p className="text-sm font-medium text-foreground" data-testid="current-model-name">
            {activeModel?.name || "No model loaded"}
          </p>
          <p className="text-xs text-muted-foreground">
            {activeModel?.backend || "No backend"}
          </p>
          
          {/* Performance Metrics */}
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground">Tokens/sec:</span>
              <span className="text-foreground font-mono ml-1" data-testid="tokens-per-sec">
                {systemMetrics.tokensPerSecond.toFixed(1)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">GPU Layers:</span>
              <span className="text-foreground font-mono ml-1">
                {systemMetrics.gpuLayers}/32
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 overflow-y-auto py-4">
        <div className="space-y-1 px-3">
          {navigationItems.map((item) => (
            <Button
              key={item.id}
              variant={activeTab === item.id ? "default" : "ghost"}
              className={`w-full justify-start ${
                activeTab === item.id
                  ? "bg-primary/20 border border-primary/30 text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
              onClick={() => onTabChange(item.id)}
              data-testid={`nav-${item.id}`}
            >
              <i className={`${item.icon} mr-3`}></i>
              {item.label}
            </Button>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="px-3 mt-6">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Quick Actions
          </h3>
          <div className="space-y-2">
            {quickActions.map((action, index) => (
              <Button
                key={index}
                variant="ghost"
                size="sm"
                className="w-full justify-start text-muted-foreground hover:text-foreground hover:bg-muted"
                data-testid={`quick-action-${index}`}
              >
                <i className={`${action.icon} mr-3`}></i>
                {action.label}
              </Button>
            ))}
          </div>
        </div>
      </nav>

      {/* System Status */}
      <div className="p-4 border-t border-border">
        <div className="text-xs text-muted-foreground space-y-2">
          <div className="flex justify-between">
            <span>GPU Memory:</span>
            <span className="text-foreground" data-testid="gpu-memory">
              {systemMetrics.gpuMemory.toFixed(1)}/24.0 GB
            </span>
          </div>
          <Progress 
            value={(systemMetrics.gpuMemory / 24.0) * 100} 
            className="h-1"
          />
          
          <div className="flex justify-between">
            <span>CPU Usage:</span>
            <span className="text-foreground" data-testid="cpu-usage">
              {Math.round(systemMetrics.cpuUsage)}%
            </span>
          </div>
          <Progress 
            value={systemMetrics.cpuUsage} 
            className="h-1"
          />
          
          <div className="flex justify-between">
            <span>Active Sessions:</span>
            <span className="text-foreground" data-testid="active-sessions">
              {systemMetrics.activeConnections}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
