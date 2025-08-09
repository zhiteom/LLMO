import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/hooks/use-toast";

export default function ModelManager() {
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: models, isLoading: modelsLoading } = useQuery({
    queryKey: ["/api/models"],
  });

  const activateModelMutation = useMutation({
    mutationFn: async (modelId: string) => {
      const response = await fetch(`/api/models/${modelId}/activate`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to activate model");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/models"] });
      toast({
        title: "Success",
        description: "Model activated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to activate model",
        variant: "destructive",
      });
    },
  });

  const handleActivateModel = async (modelId: string) => {
    setIsLoading(modelId);
    try {
      await activateModelMutation.mutateAsync(modelId);
    } finally {
      setIsLoading(null);
    }
  };

  const quickActions = [
    { 
      label: "Download Model", 
      icon: "fas fa-download", 
      color: "bg-primary hover:bg-primary/90",
      action: () => {
        toast({
          title: "Feature Coming Soon",
          description: "Model download functionality will be available soon",
        });
      }
    },
    { 
      label: "Switch Active", 
      icon: "fas fa-sync", 
      color: "bg-surface hover:bg-muted border border-border",
      action: () => {
        // This will be handled by individual model cards
      }
    },
    { 
      label: "Optimize", 
      icon: "fas fa-cogs", 
      color: "bg-surface hover:bg-muted border border-border",
      action: () => {
        toast({
          title: "Feature Coming Soon",
          description: "Model optimization tools will be available soon",
        });
      }
    },
    { 
      label: "Benchmark", 
      icon: "fas fa-chart-bar", 
      color: "bg-surface hover:bg-muted border border-border",
      action: () => {
        toast({
          title: "Feature Coming Soon",
          description: "Model benchmarking tools will be available soon",
        });
      }
    },
  ];

  const availableModels = [
    {
      name: "Mixtral-8x7B-Instruct",
      creator: "Mistral AI",
      parameters: "46.7B parameters",
      quantization: "Q4_K_M",
      size: "26.4 GB",
      description: "Mixture of experts model for high-quality instruction following"
    },
    {
      name: "GPT-4o-Mini",
      creator: "OpenAI",
      parameters: "Unknown parameters",
      quantization: "API",
      size: "Cloud",
      description: "Latest OpenAI model with multimodal capabilities"
    },
    {
      name: "Llama-3.1-70B-Instruct",
      creator: "Meta",
      parameters: "70B parameters",
      quantization: "Q4_K_M",
      size: "42.1 GB",
      description: "Large instruction-tuned model with excellent reasoning"
    },
  ];

  if (modelsLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-4xl text-muted-foreground mb-4"></i>
          <p className="text-muted-foreground">Loading models...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full p-6 overflow-y-auto" data-testid="model-manager">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-foreground mb-2">Model Management</h2>
          <p className="text-muted-foreground">Manage your local and remote language models</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {quickActions.map((action, index) => (
            <Button
              key={index}
              className={`${action.color} text-foreground p-4 h-auto flex flex-col items-center space-y-2 transition-colors`}
              onClick={action.action}
              data-testid={`quick-action-${index}`}
            >
              <i className={`${action.icon} text-2xl`}></i>
              <span className="font-medium">{action.label}</span>
            </Button>
          ))}
        </div>

        {/* Installed Models */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-foreground mb-4">Installed Models</h3>
          <div className="space-y-4">
            {models?.map((model: any) => (
              <Card 
                key={model.id} 
                className={`${model.isActive ? 'border-primary border-2' : 'border-border'}`}
                data-testid={`model-${model.id}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4">
                      <div className={`w-12 h-12 ${
                        model.isActive 
                          ? 'bg-gradient-to-br from-primary to-secondary' 
                          : 'bg-muted'
                      } rounded-lg flex items-center justify-center`}>
                        <i className={`fas ${
                          model.isActive ? 'fa-brain text-white' : 'fa-microchip text-muted-foreground'
                        }`}></i>
                      </div>
                      <div>
                        <h4 className="text-lg font-semibold text-foreground">{model.name}</h4>
                        <p className="text-muted-foreground text-sm">
                          {model.parameters ? `${model.parameters}B parameters` : 'Parameters unknown'} • 
                          {model.quantization || 'No quantization'} quantization
                        </p>
                        <div className="flex items-center space-x-4 mt-2">
                          <Badge variant={model.isActive ? "default" : "secondary"}>
                            {model.isActive ? "Active" : "Inactive"}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{model.backend}</span>
                          <span className="text-xs text-muted-foreground">
                            {model.performance?.memoryUsage || 'Unknown'} GB
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {!model.isActive && (
                        <Button
                          onClick={() => handleActivateModel(model.id)}
                          disabled={isLoading === model.id}
                          className="bg-primary hover:bg-primary/90"
                          data-testid={`activate-model-${model.id}`}
                        >
                          {isLoading === model.id ? (
                            <i className="fas fa-spinner fa-spin mr-2"></i>
                          ) : (
                            <i className="fas fa-play mr-2"></i>
                          )}
                          Load
                        </Button>
                      )}
                      <Button variant="outline" data-testid={`configure-model-${model.id}`}>
                        Configure
                      </Button>
                      {model.isActive && (
                        <Button variant="destructive" data-testid={`unload-model-${model.id}`}>
                          Unload
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Performance Metrics */}
                  {model.isActive && model.performance && (
                    <div className="grid grid-cols-4 gap-4 mt-4 pt-4 border-t border-border">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground">
                          {model.performance.tokensPerSecond?.toFixed(1) || '0.0'}
                        </p>
                        <p className="text-xs text-muted-foreground">Tokens/sec</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground">
                          {model.performance.memoryUsage?.toFixed(1) || '0.0'}
                        </p>
                        <p className="text-xs text-muted-foreground">GB Memory</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground">{model.contextLength}</p>
                        <p className="text-xs text-muted-foreground">Context</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground">
                          {model.performance.gpuLayers || 0}
                        </p>
                        <p className="text-xs text-muted-foreground">GPU Layers</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Available Models */}
        <div>
          <h3 className="text-xl font-semibold text-foreground mb-4">Available for Download</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableModels.map((model, index) => (
              <Card key={index} className="hover:border-muted-foreground transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                      <i className="fas fa-download text-muted-foreground"></i>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-foreground">{model.name}</h4>
                      <p className="text-muted-foreground text-sm mb-2">{model.creator}</p>
                      <p className="text-xs text-muted-foreground mb-3">{model.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {model.quantization} • {model.size}
                        </span>
                        <Button size="sm" className="bg-primary hover:bg-primary/90">
                          Download
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
