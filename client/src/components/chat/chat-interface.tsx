import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Message from "./message";
import { toast } from "@/hooks/use-toast";

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
  metadata?: any;
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [parameters, setParameters] = useState({
    temperature: 0.7,
    maxTokens: 2048,
    topP: 0.9,
  });

  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: conversations } = useQuery({
    queryKey: ["/api/conversations", { userId: "default-user" }],
  });

  const { data: models } = useQuery({
    queryKey: ["/api/models"],
  });

  const activeModel = models?.find((model: any) => model.isActive) || null;

  const createConversationMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
    },
  });

  const createMessageMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return response.json();
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || isGenerating) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsGenerating(true);

    try {
      // Create conversation if it doesn't exist
      if (!currentConversationId) {
        const conversation = await createConversationMutation.mutateAsync({
          userId: "default-user",
          title: input.slice(0, 50) + "...",
          modelId: activeModel?.id,
          config: parameters,
        });
        setCurrentConversationId(conversation.id);
      }

      // Save user message
      await createMessageMutation.mutateAsync({
        conversationId: currentConversationId,
        role: "user",
        content: userMessage.content,
      });

      // Generate AI response
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: userMessage.content,
          model_id: activeModel?.id,
          parameters,
        }),
      });

      if (!response.ok) throw new Error("Failed to generate response");

      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now()}-assistant`,
        role: "assistant",
        content: "",
        timestamp: new Date(),
        metadata: { model: activeModel?.name },
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Handle streaming response
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.token && !data.done) {
                  setMessages(prev => 
                    prev.map(msg => 
                      msg.id === assistantMessage.id 
                        ? { ...msg, content: msg.content + data.token }
                        : msg
                    )
                  );
                }
              } catch (e) {
                // Ignore parsing errors
              }
            }
          }
        }
      }

      // Save assistant message
      const finalMessage = messages.find(m => m.id === assistantMessage.id);
      if (finalMessage) {
        await createMessageMutation.mutateAsync({
          conversationId: currentConversationId,
          role: "assistant",
          content: finalMessage.content,
          metadata: { model: activeModel?.name },
        });
      }

    } catch (error) {
      console.error("Error generating response:", error);
      toast({
        title: "Error",
        description: "Failed to generate response. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + "px";
    }
  };

  return (
    <div className="h-full flex" data-testid="chat-interface">
      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Messages */}
        <ScrollArea className="flex-1 p-6">
          <div className="space-y-6 max-w-4xl mx-auto">
            {messages.length === 0 ? (
              <div className="text-center py-12">
                <i className="fas fa-comments text-4xl text-muted-foreground mb-4"></i>
                <h3 className="text-lg font-semibold text-foreground mb-2">Start a conversation</h3>
                <p className="text-muted-foreground">
                  Ask anything or upload files to get started with AI assistance
                </p>
              </div>
            ) : (
              messages.map((message) => (
                <Message key={message.id} message={message} />
              ))
            )}
            {isGenerating && (
              <div className="flex justify-start">
                <div className="bg-surface border border-border rounded-lg p-4 max-w-2xl">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
                      <i className="fas fa-brain text-white text-xs"></i>
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {activeModel?.name || "AI Assistant"}
                    </span>
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-border bg-surface p-4">
          <div className="flex items-end space-x-4 max-w-4xl mx-auto">
            <div className="flex-1">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  adjustTextareaHeight();
                }}
                onKeyPress={handleKeyPress}
                placeholder="Ask anything... (Markdown supported, drag & drop files, or use /commands)"
                className="min-h-[3rem] max-h-[8rem] resize-none bg-muted border-border focus:ring-primary"
                data-testid="message-input"
              />
              
              {/* Input Tools */}
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center space-x-3">
                  <Button variant="ghost" size="sm" data-testid="attach-file">
                    <i className="fas fa-paperclip mr-1"></i>
                    Attach
                  </Button>
                  <Button variant="ghost" size="sm" data-testid="voice-input">
                    <i className="fas fa-microphone mr-1"></i>
                    Voice
                  </Button>
                  <Button variant="ghost" size="sm" data-testid="code-mode">
                    <i className="fas fa-code mr-1"></i>
                    Code
                  </Button>
                </div>
                <div className="text-xs text-muted-foreground">
                  <span data-testid="token-count">{input.length}</span> characters
                </div>
              </div>
            </div>
            <Button 
              onClick={handleSendMessage}
              disabled={!input.trim() || isGenerating}
              className="bg-primary hover:bg-primary/90 px-6"
              data-testid="send-message"
            >
              <i className="fas fa-paper-plane mr-2"></i>
              Send
            </Button>
          </div>
        </div>
      </div>

      {/* Right Sidebar */}
      <div className="w-80 bg-surface border-l border-border flex flex-col">
        {/* Generation Parameters */}
        <Card className="m-4">
          <CardHeader>
            <CardTitle className="text-sm">Generation Parameters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Temperature */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs text-muted-foreground">Temperature</label>
                <span className="text-xs text-foreground font-mono" data-testid="temperature-value">
                  {parameters.temperature}
                </span>
              </div>
              <Slider
                value={[parameters.temperature]}
                onValueChange={([value]) => setParameters(prev => ({ ...prev, temperature: value }))}
                min={0}
                max={2}
                step={0.1}
                className="slider"
                data-testid="temperature-slider"
              />
            </div>

            {/* Max Tokens */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs text-muted-foreground">Max Tokens</label>
                <span className="text-xs text-foreground font-mono" data-testid="max-tokens-value">
                  {parameters.maxTokens}
                </span>
              </div>
              <Slider
                value={[parameters.maxTokens]}
                onValueChange={([value]) => setParameters(prev => ({ ...prev, maxTokens: value }))}
                min={1}
                max={4096}
                step={1}
                className="slider"
                data-testid="max-tokens-slider"
              />
            </div>

            {/* Top-p */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs text-muted-foreground">Top-p</label>
                <span className="text-xs text-foreground font-mono" data-testid="top-p-value">
                  {parameters.topP}
                </span>
              </div>
              <Slider
                value={[parameters.topP]}
                onValueChange={([value]) => setParameters(prev => ({ ...prev, topP: value }))}
                min={0}
                max={1}
                step={0.05}
                className="slider"
                data-testid="top-p-slider"
              />
            </div>
          </CardContent>
        </Card>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-4">
          <h3 className="text-sm font-semibold text-foreground mb-4">Recent Conversations</h3>
          <div className="space-y-3">
            {conversations?.slice(0, 10).map((conversation: any) => (
              <div 
                key={conversation.id}
                className="p-3 bg-muted rounded-lg hover:bg-muted/80 cursor-pointer transition-colors"
                data-testid={`conversation-${conversation.id}`}
              >
                <p className="text-sm text-foreground truncate">{conversation.title}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {new Date(conversation.updatedAt).toLocaleDateString()} • 
                  {conversation.messages?.length || 0} messages
                </p>
              </div>
            ))}
            
            {(!conversations || conversations.length === 0) && (
              <div className="text-center py-8">
                <i className="fas fa-history text-2xl text-muted-foreground mb-2"></i>
                <p className="text-sm text-muted-foreground">No conversations yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
