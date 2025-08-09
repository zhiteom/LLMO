import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type { Message, Conversation } from '@shared/schema';

interface ChatMessage extends Message {
  isStreaming?: boolean;
}

interface GenerationParameters {
  temperature: number;
  maxTokens: number;
  topP: number;
  topK: number;
  repeatPenalty: number;
}

interface ChatState {
  // Current conversation
  currentConversationId: string | null;
  messages: ChatMessage[];
  
  // UI State
  isGenerating: boolean;
  input: string;
  parameters: GenerationParameters;
  
  // Conversations
  conversations: Conversation[];
  
  // Actions
  setCurrentConversation: (id: string | null) => void;
  setMessages: (messages: ChatMessage[]) => void;
  addMessage: (message: ChatMessage) => void;
  updateMessage: (id: string, updates: Partial<ChatMessage>) => void;
  deleteMessage: (id: string) => void;
  clearMessages: () => void;
  
  setInput: (input: string) => void;
  setIsGenerating: (generating: boolean) => void;
  setParameters: (parameters: Partial<GenerationParameters>) => void;
  
  setConversations: (conversations: Conversation[]) => void;
  addConversation: (conversation: Conversation) => void;
  updateConversation: (id: string, updates: Partial<Conversation>) => void;
  deleteConversation: (id: string) => void;
  
  // Stream handling
  startStreaming: (messageId: string) => void;
  appendToStream: (messageId: string, token: string) => void;
  endStreaming: (messageId: string) => void;
  
  // Reset state
  reset: () => void;
}

const defaultParameters: GenerationParameters = {
  temperature: 0.7,
  maxTokens: 2048,
  topP: 0.9,
  topK: 40,
  repeatPenalty: 1.1,
};

export const useChatStore = create<ChatState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        currentConversationId: null,
        messages: [],
        isGenerating: false,
        input: '',
        parameters: defaultParameters,
        conversations: [],

        // Conversation management
        setCurrentConversation: (id) => {
          set((state) => ({
            currentConversationId: id,
            messages: [], // Clear messages when switching conversations
          }));
        },

        // Message management
        setMessages: (messages) => set({ messages }),
        
        addMessage: (message) =>
          set((state) => ({
            messages: [...state.messages, message],
          })),

        updateMessage: (id, updates) =>
          set((state) => ({
            messages: state.messages.map((msg) =>
              msg.id === id ? { ...msg, ...updates } : msg
            ),
          })),

        deleteMessage: (id) =>
          set((state) => ({
            messages: state.messages.filter((msg) => msg.id !== id),
          })),

        clearMessages: () => set({ messages: [] }),

        // UI state
        setInput: (input) => set({ input }),
        setIsGenerating: (isGenerating) => set({ isGenerating }),
        setParameters: (updates) =>
          set((state) => ({
            parameters: { ...state.parameters, ...updates },
          })),

        // Conversation list management
        setConversations: (conversations) => set({ conversations }),
        
        addConversation: (conversation) =>
          set((state) => ({
            conversations: [conversation, ...state.conversations],
          })),

        updateConversation: (id, updates) =>
          set((state) => ({
            conversations: state.conversations.map((conv) =>
              conv.id === id ? { ...conv, ...updates } : conv
            ),
          })),

        deleteConversation: (id) =>
          set((state) => ({
            conversations: state.conversations.filter((conv) => conv.id !== id),
            currentConversationId: state.currentConversationId === id ? null : state.currentConversationId,
          })),

        // Streaming functionality
        startStreaming: (messageId) =>
          set((state) => ({
            messages: state.messages.map((msg) =>
              msg.id === messageId ? { ...msg, isStreaming: true } : msg
            ),
          })),

        appendToStream: (messageId, token) =>
          set((state) => ({
            messages: state.messages.map((msg) =>
              msg.id === messageId
                ? { ...msg, content: msg.content + token }
                : msg
            ),
          })),

        endStreaming: (messageId) =>
          set((state) => ({
            messages: state.messages.map((msg) =>
              msg.id === messageId ? { ...msg, isStreaming: false } : msg
            ),
            isGenerating: false,
          })),

        // Reset
        reset: () =>
          set({
            currentConversationId: null,
            messages: [],
            isGenerating: false,
            input: '',
            parameters: defaultParameters,
            conversations: [],
          }),
      }),
      {
        name: 'chat-store',
        partialize: (state) => ({
          conversations: state.conversations,
          parameters: state.parameters,
        }),
      }
    ),
    {
      name: 'chat-store',
    }
  )
);
