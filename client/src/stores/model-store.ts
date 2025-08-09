import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { Model } from '@shared/schema';

interface ModelConfig {
  gpuLayers?: number;
  temperature?: number;
  topP?: number;
  topK?: number;
  repeatPenalty?: number;
  contextLength?: number;
}

interface ModelState {
  // Models
  models: Model[];
  activeModel: Model | null;
  
  // Loading states
  isLoading: boolean;
  isActivating: string | null;
  isDownloading: string | null;
  
  // Model operations
  loadModels: () => Promise<void>;
  activateModel: (modelId: string) => Promise<void>;
  updateModelConfig: (modelId: string, config: ModelConfig) => Promise<void>;
  addModel: (model: Model) => void;
  removeModel: (modelId: string) => void;
  
  // Performance tracking
  updateModelPerformance: (modelId: string, performance: any) => void;
  
  // Model management
  downloadModel: (modelInfo: any) => Promise<void>;
  unloadModel: (modelId: string) => Promise<void>;
  
  // Getters
  getModelById: (id: string) => Model | undefined;
  getAvailableModels: () => any[];
  
  // Reset
  reset: () => void;
}

const availableModelsForDownload = [
  {
    id: 'mixtral-8x7b',
    name: 'Mixtral-8x7B-Instruct',
    creator: 'Mistral AI',
    parameters: 46.7,
    quantization: 'Q4_K_M',
    size: '26.4 GB',
    description: 'Mixture of experts model for high-quality instruction following',
    downloadUrl: 'https://huggingface.co/TheBloke/Mixtral-8x7B-Instruct-v0.1-GGUF',
  },
  {
    id: 'llama-3.1-70b',
    name: 'Llama-3.1-70B-Instruct',
    creator: 'Meta',
    parameters: 70,
    quantization: 'Q4_K_M',
    size: '42.1 GB',
    description: 'Large instruction-tuned model with excellent reasoning capabilities',
    downloadUrl: 'https://huggingface.co/TheBloke/Llama-2-70B-Chat-GGUF',
  },
  {
    id: 'deepseek-coder-33b',
    name: 'DeepSeek-Coder-33B-Instruct',
    creator: 'DeepSeek',
    parameters: 33,
    quantization: 'Q5_K_M',
    size: '22.8 GB',
    description: 'Advanced coding model with excellent programming capabilities',
    downloadUrl: 'https://huggingface.co/TheBloke/deepseek-coder-33b-instruct-GGUF',
  },
];

export const useModelStore = create<ModelState>()(
  devtools(
    (set, get) => ({
      // Initial state
      models: [],
      activeModel: null,
      isLoading: false,
      isActivating: null,
      isDownloading: null,

      // Load models from API
      loadModels: async () => {
        set({ isLoading: true });
        try {
          const response = await fetch('/api/models');
          if (!response.ok) throw new Error('Failed to fetch models');
          
          const models: Model[] = await response.json();
          const activeModel = models.find(m => m.isActive) || null;
          
          set({ 
            models, 
            activeModel,
            isLoading: false 
          });
        } catch (error) {
          console.error('Failed to load models:', error);
          set({ isLoading: false });
          throw error;
        }
      },

      // Activate a model
      activateModel: async (modelId: string) => {
        set({ isActivating: modelId });
        try {
          const response = await fetch(`/api/models/${modelId}/activate`, {
            method: 'POST',
          });
          
          if (!response.ok) throw new Error('Failed to activate model');
          
          // Update local state
          set((state) => {
            const updatedModels = state.models.map(model => ({
              ...model,
              isActive: model.id === modelId,
            }));
            
            return {
              models: updatedModels,
              activeModel: updatedModels.find(m => m.id === modelId) || null,
              isActivating: null,
            };
          });
        } catch (error) {
          console.error('Failed to activate model:', error);
          set({ isActivating: null });
          throw error;
        }
      },

      // Update model configuration
      updateModelConfig: async (modelId: string, config: ModelConfig) => {
        try {
          const response = await fetch(`/api/models/${modelId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ config }),
          });
          
          if (!response.ok) throw new Error('Failed to update model config');
          
          const updatedModel = await response.json();
          
          set((state) => ({
            models: state.models.map(model =>
              model.id === modelId ? updatedModel : model
            ),
            activeModel: state.activeModel?.id === modelId ? updatedModel : state.activeModel,
          }));
        } catch (error) {
          console.error('Failed to update model config:', error);
          throw error;
        }
      },

      // Add model to local state
      addModel: (model) =>
        set((state) => ({
          models: [...state.models, model],
        })),

      // Remove model
      removeModel: (modelId) =>
        set((state) => ({
          models: state.models.filter(m => m.id !== modelId),
          activeModel: state.activeModel?.id === modelId ? null : state.activeModel,
        })),

      // Update model performance metrics
      updateModelPerformance: (modelId, performance) =>
        set((state) => ({
          models: state.models.map(model =>
            model.id === modelId
              ? { ...model, performance: { ...(model.performance || {}), ...performance } }
              : model
          ),
          activeModel: state.activeModel?.id === modelId
            ? { ...state.activeModel, performance: { ...(state.activeModel.performance || {}), ...performance } }
            : state.activeModel,
        })),

      // Download a new model (placeholder for actual implementation)
      downloadModel: async (modelInfo) => {
        set({ isDownloading: modelInfo.id });
        try {
          // In a real implementation, this would:
          // 1. Start download from HuggingFace or other source
          // 2. Show download progress
          // 3. Add to models list when complete
          
          // For now, simulate the download process
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          const newModel: Model = {
            id: `model-${Date.now()}`,
            name: modelInfo.name,
            path: `/models/${modelInfo.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.gguf`,
            backend: 'llama-cpp-python',
            parameters: modelInfo.parameters,
            quantization: modelInfo.quantization,
            contextLength: 4096,
            isActive: false,
            isLoaded: false,
            config: {
              temperature: 0.7,
              topP: 0.9,
              topK: 40,
              repeatPenalty: 1.1,
            },
            performance: null,
            createdAt: new Date(),
          };
          
          // Add to backend
          const response = await fetch('/api/models', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newModel),
          });
          
          if (!response.ok) throw new Error('Failed to save model');
          
          const savedModel = await response.json();
          get().addModel(savedModel);
          
        } catch (error) {
          console.error('Failed to download model:', error);
          throw error;
        } finally {
          set({ isDownloading: null });
        }
      },

      // Unload model
      unloadModel: async (modelId: string) => {
        try {
          // In a real implementation, this would unload the model from memory
          set((state) => ({
            models: state.models.map(model =>
              model.id === modelId
                ? { ...model, isLoaded: false, isActive: false }
                : model
            ),
            activeModel: state.activeModel?.id === modelId ? null : state.activeModel,
          }));
        } catch (error) {
          console.error('Failed to unload model:', error);
          throw error;
        }
      },

      // Getters
      getModelById: (id: string) => {
        return get().models.find(model => model.id === id);
      },

      getAvailableModels: () => {
        return availableModelsForDownload;
      },

      // Reset state
      reset: () =>
        set({
          models: [],
          activeModel: null,
          isLoading: false,
          isActivating: null,
          isDownloading: null,
        }),
    }),
    {
      name: 'model-store',
    }
  )
);
