import { useState } from "react";
import Sidebar from "@/components/sidebar/sidebar";
import ChatInterface from "@/components/chat/chat-interface";
import ModelManager from "@/components/models/model-manager";
import PerformanceDashboard from "@/components/monitoring/performance-dashboard";
import CodeEditor from "@/components/code/code-editor";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("chat");
  const [mode, setMode] = useState("auto");

  const tabs = [
    { id: "chat", label: "Chat", icon: "fas fa-comments" },
    { id: "models", label: "Models", icon: "fas fa-server" },
    { id: "code", label: "Code", icon: "fas fa-code" },
    { id: "datasets", label: "Datasets", icon: "fas fa-database" },
    { id: "monitoring", label: "Monitor", icon: "fas fa-chart-line" },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case "chat":
        return <ChatInterface />;
      case "models":
        return <ModelManager />;
      case "code":
        return <CodeEditor />;
      case "datasets":
        return (
          <div className="h-full p-6 overflow-y-auto" data-testid="datasets-content">
            <div className="max-w-6xl mx-auto">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">Dataset Management</h2>
                <p className="text-muted-foreground">Import and analyze datasets for training and evaluation</p>
              </div>
              
              {/* Dataset upload area */}
              <div className="bg-surface border border-border rounded-lg p-8 text-center">
                <i className="fas fa-database text-4xl text-muted-foreground mb-4"></i>
                <h3 className="text-lg font-semibold text-white mb-2">No datasets uploaded</h3>
                <p className="text-muted-foreground mb-4">
                  Upload CSV, JSON, or Parquet files to get started with data analysis
                </p>
                <Button className="bg-primary hover:bg-primary/90">
                  <i className="fas fa-upload mr-2"></i>
                  Upload Dataset
                </Button>
              </div>
            </div>
          </div>
        );
      case "monitoring":
        return <PerformanceDashboard />;
      default:
        return <ChatInterface />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden" data-testid="dashboard">
      <Sidebar 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        data-testid="sidebar"
      />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="bg-surface border-b border-border px-6 py-4" data-testid="header">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {/* Tab Navigation */}
              <div className="flex space-x-1 bg-muted rounded-lg p-1">
                {tabs.map((tab) => (
                  <Button
                    key={tab.id}
                    variant={activeTab === tab.id ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 text-sm font-medium ${
                      activeTab === tab.id
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                    data-testid={`tab-${tab.id}`}
                  >
                    <i className={`${tab.icon} mr-2`}></i>
                    {tab.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-4">
              {/* Mode Toggle */}
              <div className="flex items-center space-x-2">
                <span className="text-sm text-muted-foreground">Mode:</span>
                <Select value={mode} onValueChange={setMode}>
                  <SelectTrigger className="w-24 h-8" data-testid="mode-selector">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto</SelectItem>
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="offline">Offline</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Connection Status */}
              <div className="flex items-center space-x-2" data-testid="connection-status">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-muted-foreground">Connected</span>
              </div>

              {/* User Menu */}
              <Avatar className="w-8 h-8" data-testid="user-avatar">
                <AvatarImage src="" />
                <AvatarFallback className="bg-muted">
                  <i className="fas fa-user text-muted-foreground text-sm"></i>
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-hidden" data-testid="main-content">
          {renderTabContent()}
        </main>
      </div>
    </div>
  );
}
