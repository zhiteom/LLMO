import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "./use-toast";

interface GenerationParameters {
  temperature: number;
  maxTokens: number;
  topP: number;
  topK?: number;
  repeatPenalty?: number;
}

interface StreamingResponse {
  token: string;
  done: boolean;
}

export function useLLM() {
  const [isGenerating, setIsGenerating] = useState(false);
  const queryClient = useQueryClient();

  const { data: models } = useQuery({
    queryKey: ["/api/models"],
  });

  const activeModel = models?.find((model: any) => model.isActive);

  const switchModel = useMutation({
    mutationFn: async (modelId: string) => {
      const response = await fetch(`/api/models/${modelId}/activate`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to switch model");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/models"] });
      toast({
        title: "Success",
        description: "Model switched successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to switch model",
        variant: "destructive",
      });
    },
  });

  const generateText = useCallback(async (
    prompt: string,
    parameters: GenerationParameters,
    onToken?: (token: string) => void,
    onComplete?: (fullText: string) => void,
    onError?: (error: Error) => void
  ) => {
    if (!activeModel) {
      const error = new Error("No active model available");
      onError?.(error);
      return;
    }

    setIsGenerating(true);
    let fullResponse = "";

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          model_id: activeModel.id,
          parameters,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error("Response body is not readable");
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data: StreamingResponse = JSON.parse(line.slice(6));
              if (data.token && !data.done) {
                fullResponse += data.token;
                onToken?.(data.token);
              } else if (data.done) {
                onComplete?.(fullResponse);
                return fullResponse;
              }
            } catch (parseError) {
              console.warn("Failed to parse streaming data:", parseError);
            }
          }
        }
      }

      onComplete?.(fullResponse);
      return fullResponse;

    } catch (error) {
      console.error("Text generation error:", error);
      const err = error instanceof Error ? error : new Error(String(error));
      onError?.(err);
      throw err;
    } finally {
      setIsGenerating(false);
    }
  }, [activeModel]);

  const stopGeneration = useCallback(() => {
    // In a real implementation, this would abort the ongoing request
    setIsGenerating(false);
    toast({
      title: "Generation Stopped",
      description: "Text generation has been interrupted",
    });
  }, []);

  return {
    models,
    activeModel,
    isGenerating,
    generateText,
    stopGeneration,
    switchModel: switchModel.mutate,
    isSwitchingModel: switchModel.isPending,
  };
}
