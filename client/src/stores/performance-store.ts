import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { SystemMetrics } from '@shared/schema';

interface PerformanceMetrics {
  cpuUsage: number;
  memoryUsage: number;
  gpuUsage: number;
  gpuMemory: number;
  tokensPerSecond: number;
  queueLength: number;
  activeConnections: number;
  timestamp: Date;
}

interface SystemInfo {
  hardware: {
    gpu: string;
    cpu: string;
    ram: string;
    storage: string;
  };
  software: {
    python: string;
    cuda: string;
    llamaCpp: string;
    backend: string;
  };
  performance: {
    avgTokensPerSec: number;
    peakTokensPerSec: number;
    uptime: string;
    totalRequests: number;
  };
}

interface PerformanceState {
  // Current metrics
  currentMetrics: PerformanceMetrics;
  metricsHistory: PerformanceMetrics[];
  
  // System information
  systemInfo: SystemInfo;
  
  // Connection state
  isConnected: boolean;
  lastUpdated: Date | null;
  
  // Actions
  updateMetrics: (metrics: Partial<PerformanceMetrics>) => void;
  addMetricsToHistory: (metrics: PerformanceMetrics) => void;
  setSystemInfo: (info: SystemInfo) => void;
  setConnectionStatus: (connected: boolean) => void;
  
  // WebSocket handling
  handleWebSocketMessage: (message: any) => void;
  
  // Data management
  loadHistoricalMetrics: () => Promise<void>;
  clearHistory: () => void;
  
  // Reset
  reset: () => void;
}

const defaultMetrics: PerformanceMetrics = {
  cpuUsage: 0,
  memoryUsage: 0,
  gpuUsage: 0,
  gpuMemory: 0,
  tokensPerSecond: 0,
  queueLength: 0,
  activeConnections: 0,
  timestamp: new Date(),
};

const defaultSystemInfo: SystemInfo = {
  hardware: {
    gpu: 'Unknown',
    cpu: 'Unknown',
    ram: 'Unknown',
    storage: 'Unknown',
  },
  software: {
    python: 'Unknown',
    cuda: 'Unknown',
    llamaCpp: 'Unknown',
    backend: 'Unknown',
  },
  performance: {
    avgTokensPerSec: 0,
    peakTokensPerSec: 0,
    uptime: '0s',
    totalRequests: 0,
  },
};

export const usePerformanceStore = create<PerformanceState>()(
  devtools(
    (set, get) => ({
      // Initial state
      currentMetrics: defaultMetrics,
      metricsHistory: [],
      systemInfo: defaultSystemInfo,
      isConnected: false,
      lastUpdated: null,

      // Update current metrics
      updateMetrics: (updates) =>
        set((state) => ({
          currentMetrics: {
            ...state.currentMetrics,
            ...updates,
            timestamp: new Date(),
          },
          lastUpdated: new Date(),
        })),

      // Add metrics to history (keep last 100 entries)
      addMetricsToHistory: (metrics) =>
        set((state) => ({
          metricsHistory: [
            metrics,
            ...state.metricsHistory.slice(0, 99)
          ],
        })),

      // Set system information
      setSystemInfo: (info) =>
        set({ systemInfo: info }),

      // Set connection status
      setConnectionStatus: (connected) =>
        set({ 
          isConnected: connected,
          lastUpdated: connected ? new Date() : null,
        }),

      // Handle WebSocket messages
      handleWebSocketMessage: (message) => {
        const { type, data } = message;
        
        switch (type) {
          case 'metrics_update':
            const newMetrics: PerformanceMetrics = {
              ...data,
              timestamp: new Date(),
            };
            
            get().updateMetrics(data);
            get().addMetricsToHistory(newMetrics);
            break;
            
          case 'system_info':
            get().setSystemInfo(data);
            break;
            
          case 'system_status':
            get().setConnectionStatus(data.connected);
            break;
            
          default:
            break;
        }
      },

      // Load historical metrics from API
      loadHistoricalMetrics: async () => {
        try {
          const response = await fetch('/api/metrics?limit=100');
          if (!response.ok) throw new Error('Failed to fetch metrics');
          
          const metrics: SystemMetrics[] = await response.json();
          
          const formattedMetrics: PerformanceMetrics[] = metrics.map(metric => ({
            cpuUsage: metric.cpuUsage || 0,
            memoryUsage: metric.memoryUsage || 0,
            gpuUsage: metric.gpuUsage || 0,
            gpuMemory: metric.gpuMemory || 0,
            tokensPerSecond: metric.tokensPerSecond || 0,
            queueLength: metric.queueLength || 0,
            activeConnections: metric.activeConnections || 0,
            timestamp: new Date(metric.timestamp || new Date()),
          }));

          set({ 
            metricsHistory: formattedMetrics,
            currentMetrics: formattedMetrics[0] || defaultMetrics,
          });
        } catch (error) {
          console.error('Failed to load historical metrics:', error);
          throw error;
        }
      },

      // Clear metrics history
      clearHistory: () =>
        set({ 
          metricsHistory: [],
          currentMetrics: defaultMetrics,
        }),

      // Reset all state
      reset: () =>
        set({
          currentMetrics: defaultMetrics,
          metricsHistory: [],
          systemInfo: defaultSystemInfo,
          isConnected: false,
          lastUpdated: null,
        }),
    }),
    {
      name: 'performance-store',
    }
  )
);

// Initialize system info with realistic defaults
usePerformanceStore.getState().setSystemInfo({
  hardware: {
    gpu: 'RTX 4090',
    cpu: 'AMD Ryzen 9 7950X',
    ram: '64 GB DDR5',
    storage: '2TB NVMe SSD',
  },
  software: {
    python: '3.11.7',
    cuda: '12.1',
    llamaCpp: '0.2.27',
    backend: 'llama-cpp-python',
  },
  performance: {
    avgTokensPerSec: 42.1,
    peakTokensPerSec: 68.7,
    uptime: '2d 14h 32m',
    totalRequests: 1247,
  },
});
