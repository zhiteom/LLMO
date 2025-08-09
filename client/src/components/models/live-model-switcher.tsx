import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { 
  Cpu,
  Zap,
  Brain,
  Activity,
  Loader2,
  CheckCircle,
  XCircle,
  Settings,
  Gauge,
  Download,
  Play,
  Pause,
  RotateCcw
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Model } from "@shared/schema";
import { modelSelector } from "../../hooks/use-model-selector";

interface LiveModelSwitcherProps {
  currentModel: Model | null;
  onModelChange: (model: Model) => void;
}

export default function LiveModelSwitcher({ currentModel, onModelChange }: LiveModelSwitcherProps) {
  const [isAutoSelecting, setIsAutoSelecting] = useState(false);
  const [performanceMode, setPerformanceMode] = useState<"speed" | "balanced" | "quality" | "maximum">("balanced");
  const [autoSwitchEnabled, setAutoSwitchEnabled] = useState(true);
  const queryClient = useQueryClient();

  const { data: models = [], isLoading } = useQuery<Model[]>({
    queryKey: ["/api/models"],
  });

  const switchModelMutation = useMutation({
    mutationFn: async (modelId: string) => {
      const response = await fetch(`/api/models/${modelId}/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw new Error("Failed to switch model");
      return response.json();
    },
    onSuccess: (updatedModel) => {
      queryClient.invalidateQueries({ queryKey: ["/api/models"] });
      onModelChange(updatedModel);
    },
  });

  const loadModelMutation = useMutation({
    mutationFn: async (modelId: string) => {
      const response = await fetch(`/api/models/${modelId}/load`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to load model");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/models"] });
    },
  });

  const unloadModelMutation = useMutation({
    mutationFn: async (modelId: string) => {
      const response = await fetch(`/api/models/${modelId}/unload`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to unload model");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/models"] });
    },
  });

  const restartModelMutation = useMutation({
    mutationFn: async (modelId: string) => {
      const response = await fetch(`/api/models/${modelId}/restart`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to restart model");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/models"] });
    },
  });

  const handleModelSwitch = async (modelId: string) => {
    const model = models.find(m => m.id === modelId);
    if (!model) return;

    // Load model if not loaded
    if (!model.isLoaded) {
      await loadModelMutation.mutateAsync(modelId);
    }

    // Switch to model
    await switchModelMutation.mutateAsync(modelId);
  };

  const handleAutoModelSelection = async (prompt: string) => {
    if (!autoSwitchEnabled || performanceMode === "maximum") return;

    setIsAutoSelecting(true);
    try {
      const recommendation = await modelSelector.recommendModel(prompt, models, {
        performance: performanceMode,
        contextLength: prompt.length * 4,
      });

      if (recommendation.modelId !== currentModel?.id) {
        await handleModelSwitch(recommendation.modelId);
      }
    } catch (error) {
      console.error("Auto model selection failed:", error);
    } finally {
      setIsAutoSelecting(false);
    }
  };

  const getModelStatus = (model: Model) => {
    if (!model.isLoaded) return "unloaded";
    if (!model.isActive) return "loaded";
    return "active";
  };

  const getModelStatusColor = (status: string) => {
    switch (status) {
      case "active": return "text-green-500";
      case "loaded": return "text-yellow-500";
      case "unloaded": return "text-muted-foreground";
      default: return "text-muted-foreground";
    }
  };

  const getModelStatusIcon = (status: string) => {
    switch (status) {
      case "active": return CheckCircle;
      case "loaded": return Activity;
      case "unloaded": return XCircle;
      default: return XCircle;
    }
  };

  const getPerformanceMetrics = (model: Model) => {
    const performance = model.performance as any;
    return {
      tokensPerSecond: performance?.tokensPerSecond || 0,
      memoryUsage: performance?.memoryUsage || 0,
      cpuUsage: performance?.cpuUsage || 0,
      gpuUsage: performance?.gpuUsage || 0,
    };
  };

  useEffect(() => {
    // Expose auto selection function globally for chat interface
    (window as any).autoSelectModel = handleAutoModelSelection;
  }, []);

  if (isLoading) {
    return (
      <Card data-testid="model-switcher">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <CardTitle>Loading Models...</CardTitle>
          </div>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card data-testid="model-switcher">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            Live Model Switcher
          </div>
          {isAutoSelecting && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <Loader2 className="w-3 h-3 animate-spin" />
              Auto-selecting...
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Hot-swap between models without restarting. AI-powered model selection available.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Current Active Model */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Active Model</Label>
          {currentModel ? (
            <div className="flex items-center justify-between p-3 rounded-lg border bg-primary/5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span className="font-medium">{currentModel.name}</span>
                </div>
                <Badge variant="secondary">{currentModel.backend}</Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                {(() => {
                  const metrics = getPerformanceMetrics(currentModel);
                  return (
                    <>
                      <div className="flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        {metrics.tokensPerSecond} t/s
                      </div>
                      <div className="flex items-center gap-1">
                        <Cpu className="w-3 h-3" />
                        {metrics.cpuUsage}%
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-lg border border-dashed text-center text-muted-foreground">
              No active model
            </div>
          )}
        </div>

        {/* Quick Model Selector */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Quick Switch</Label>
          <Select 
            value={currentModel?.id || ""} 
            onValueChange={handleModelSwitch}
            data-testid="model-selector"
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a model..." />
            </SelectTrigger>
            <SelectContent>
              {models.map((model) => {
                const status = getModelStatus(model);
                const StatusIcon = getModelStatusIcon(status);
                const metrics = getPerformanceMetrics(model);

                return (
                  <SelectItem key={model.id} value={model.id} data-testid={`model-${model.id}`}>
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-2">
                        <StatusIcon className={`w-4 h-4 ${getModelStatusColor(status)}`} />
                        <span>{model.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {model.backend}
                        </Badge>
                      </div>
                      {model.isLoaded && (
                        <span className="text-xs text-muted-foreground ml-2">
                          {metrics.tokensPerSecond} t/s
                        </span>
                      )}
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        <Separator />

        {/* AI Auto-Selection Settings */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">AI Model Auto-Selection</Label>
            <Switch 
              checked={autoSwitchEnabled} 
              onCheckedChange={setAutoSwitchEnabled}
              data-testid="switch-auto-select"
            />
          </div>

          {autoSwitchEnabled && (
            <div className="space-y-4 pl-4 border-l-2">
              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">Performance Mode</Label>
                <Select 
                  value={performanceMode} 
                  onValueChange={(value: any) => setPerformanceMode(value)}
                  data-testid="performance-mode-selector"
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="speed">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4" />
                        Speed Priority
                      </div>
                    </SelectItem>
                    <SelectItem value="balanced">
                      <div className="flex items-center gap-2">
                        <Gauge className="w-4 h-4" />
                        Balanced
                      </div>
                    </SelectItem>
                    <SelectItem value="quality">
                      <div className="flex items-center gap-2">
                        <Brain className="w-4 h-4" />
                        Quality Priority
                      </div>
                    </SelectItem>
                    <SelectItem value="maximum">
                      <div className="flex items-center gap-2">
                        <Activity className="w-4 h-4" />
                        Maximum Performance
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {performanceMode !== "maximum" && (
                <div className="text-xs text-muted-foreground p-2 rounded bg-muted/50">
                  AI will automatically choose the best model for each task based on your performance preference.
                </div>
              )}

              {performanceMode === "maximum" && (
                <div className="text-xs text-orange-600 p-2 rounded bg-orange-50 dark:bg-orange-950/20">
                  Maximum performance mode: Auto-selection disabled for fastest response times.
                </div>
              )}
            </div>
          )}
        </div>

        <Separator />

        {/* Model Management */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Model Management</Label>
          <div className="grid grid-cols-1 gap-2">
            {models.map((model) => {
              const status = getModelStatus(model);
              const StatusIcon = getModelStatusIcon(status);
              const metrics = getPerformanceMetrics(model);

              return (
                <div
                  key={model.id}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                  data-testid={`model-card-${model.id}`}
                >
                  <div className="flex items-center gap-3">
                    <StatusIcon className={`w-4 h-4 ${getModelStatusColor(status)}`} />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{model.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {model.backend}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                        <span>{model.parameters} params</span>
                        <span>{model.quantization}</span>
                        {model.isLoaded && (
                          <>
                            <span>{metrics.tokensPerSecond} t/s</span>
                            <span>{metrics.memoryUsage}MB</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {!model.isLoaded && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => loadModelMutation.mutate(model.id)}
                        disabled={loadModelMutation.isPending}
                        data-testid={`button-load-${model.id}`}
                      >
                        <Download className="w-3 h-3" />
                      </Button>
                    )}

                    {model.isLoaded && !model.isActive && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleModelSwitch(model.id)}
                        disabled={switchModelMutation.isPending}
                        data-testid={`button-activate-${model.id}`}
                      >
                        <Play className="w-3 h-3" />
                      </Button>
                    )}

                    {model.isLoaded && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => unloadModelMutation.mutate(model.id)}
                        disabled={unloadModelMutation.isPending || model.isActive}
                        data-testid={`button-unload-${model.id}`}
                      >
                        <Pause className="w-3 h-3" />
                      </Button>
                    )}

                    {model.isLoaded && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => restartModelMutation.mutate(model.id)}
                        disabled={restartModelMutation.isPending}
                        data-testid={`button-restart-${model.id}`}
                      >
                        <RotateCcw className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}