import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Send, Bot, User, Sparkles, Code, Zap, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Conversation, Message } from "@shared/schema";

export default function Home() {
  const [selectedModel, setSelectedModel] = useState("openai/gpt-4o");
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState("");
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch conversations
  const { data: conversations = [], isLoading: conversationsLoading } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations"],
  });

  // Fetch messages for active conversation
  const { data: messages = [], isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ["/api/conversations", activeConversationId, "messages"],
    enabled: !!activeConversationId,
  });

  // Create new conversation mutation
  const createConversationMutation = useMutation({
    mutationFn: async (data: { title: string; model: string }) => {
      const response = await apiRequest("POST", "/api/conversations", data);
      return response.json();
    },
    onSuccess: (conversation: Conversation) => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      setActiveConversationId(conversation.id);
      toast({
        title: "New conversation created",
        description: "Ready to start coding!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create conversation",
        variant: "destructive",
      });
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async ({ conversationId, content, model }: { conversationId: string; content: string; model: string }) => {
      const response = await apiRequest("POST", `/api/conversations/${conversationId}/messages`, {
        content,
        model,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations", activeConversationId, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send message",
        variant: "destructive",
      });
    },
  });


  // Create initial conversation if none exists
  useEffect(() => {
    if (!conversationsLoading && conversations.length === 0) {
      createConversationMutation.mutate({
        title: "New Chat",
        model: selectedModel,
      });
    } else if (conversations.length > 0 && !activeConversationId) {
      setActiveConversationId(conversations[0].id);
    }
  }, [conversations, conversationsLoading, activeConversationId, selectedModel]);

  const handleNewConversation = () => {
    createConversationMutation.mutate({
      title: "New Chat",
      model: selectedModel,
    });
    setMessageInput("");
  };


  const handleSendMessage = () => {
    if (messageInput.trim()) {
      if (!activeConversationId) {
        createConversationMutation.mutate({
          title: messageInput.slice(0, 50),
          model: selectedModel,
        });
      } else {
        sendMessageMutation.mutate({
          conversationId: activeConversationId,
          content: messageInput,
          model: selectedModel,
        });
      }
      setMessageInput("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTimestamp = (timestamp: Date | string | null) => {
    if (!timestamp) return "";
    const messageDate = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
    const now = new Date();
    const diff = now.getTime() - messageDate.getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
    return messageDate.toLocaleDateString();
  };

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="border-b border-border/50 glass-effect sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-purple-600 rounded-xl flex items-center justify-center neon-glow floating-animation">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                  🤖 OpenRouter Chatbot
                </h1>
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full pulse-ring"></div>
                  AI Coding Assistant Ready
                </p>
              </div>
            </div>
            
            <Select value={selectedModel} onValueChange={setSelectedModel}>
              <SelectTrigger className="w-48 bg-secondary/50 border-border/50" data-testid="select-model">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="openai/gpt-4o">GPT-4 Omni</SelectItem>
                <SelectItem value="anthropic/claude-3-opus">Claude 3 Opus</SelectItem>
                <SelectItem value="deepseek/deepseek-r1">DeepSeek R1</SelectItem>
                <SelectItem value="google/gemini-pro">Gemini Pro</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      {/* Main Chat Area */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Chat Messages */}
          <div className="lg:col-span-2">
            <Card className="h-[600px] glass-effect neon-glow">
              <div className="p-6 border-b border-border/50">
                <h2 className="font-semibold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  Chat with AI
                </h2>
              </div>
              
              <ScrollArea className="h-[460px] p-6">
                <div className="space-y-6">
                  {messages.length === 0 && (
                    <div className="text-center py-12">
                      <Bot className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">Start a conversation by typing a message below</p>
                    </div>
                  )}
                  
                  {messages.map((message) => (
                    <div key={message.id} className={cn(
                      "flex gap-4",
                      message.role === "user" ? "justify-end" : "justify-start"
                    )}>
                      <div className={cn(
                        "flex gap-3 max-w-[80%]",
                        message.role === "user" ? "flex-row-reverse" : "flex-row"
                      )}>
                        <div className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                          message.role === "user" ? "bg-primary" : "bg-accent"
                        )}>
                          {message.role === "user" ? (
                            <User className="w-4 h-4 text-primary-foreground" />
                          ) : (
                            <Bot className="w-4 h-4 text-accent-foreground" />
                          )}
                        </div>
                        <div className={cn(
                          "rounded-xl px-4 py-3",
                          message.role === "user" 
                            ? "bg-primary text-primary-foreground" 
                            : "bg-secondary text-secondary-foreground"
                        )}>
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                          <p className="text-xs opacity-70 mt-1">
                            {formatTimestamp(message.timestamp)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {(messagesLoading || sendMessageMutation.isPending) && (
                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center flex-shrink-0">
                        <Bot className="w-4 h-4 text-accent-foreground" />
                      </div>
                      <div className="bg-secondary text-secondary-foreground rounded-xl px-4 py-3">
                        <p className="text-sm typing-animation">Thinking</p>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
              
              <div className="p-6 border-t border-border/50">
                <div className="flex gap-3">
                  <Input
                    type="text"
                    placeholder="Ask me anything about coding..."
                    className="flex-1 bg-background/50"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyDown={handleKeyPress}
                    disabled={messagesLoading || sendMessageMutation.isPending}
                    data-testid="input-message"
                  />
                  <Button 
                    onClick={handleSendMessage}
                    disabled={!messageInput.trim() || messagesLoading || sendMessageMutation.isPending}
                    className="hover-lift"
                    data-testid="button-send-message"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Press Enter to send • Powered by OpenRouter
                </p>
              </div>
            </Card>
          </div>

          {/* Features Sidebar */}
          <div className="space-y-6">
            <Card className="p-6 bg-card/50 border-border/50 backdrop-blur-sm">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Code className="w-4 h-4 text-primary" />
                Features
              </h3>
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50">
                  <Zap className="w-5 h-5 text-yellow-500" />
                  <div>
                    <p className="text-sm font-medium">Lightning Fast</p>
                    <p className="text-xs text-muted-foreground">Optimized for speed</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50">
                  <Globe className="w-5 h-5 text-blue-500" />
                  <div>
                    <p className="text-sm font-medium">Multiple Models</p>
                    <p className="text-xs text-muted-foreground">GPT-4, Claude, DeepSeek</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50">
                  <Sparkles className="w-5 h-5 text-purple-500" />
                  <div>
                    <p className="text-sm font-medium">AI-Powered</p>
                    <p className="text-xs text-muted-foreground">Intelligent responses</p>
                  </div>
                </div>
              </div>
            </Card>
            
            <Card className="p-6 bg-card/50 border-border/50 backdrop-blur-sm">
              <h3 className="font-semibold mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Button 
                  variant="outline" 
                  className="w-full justify-start" 
                  onClick={handleNewConversation}
                  data-testid="button-new-conversation"
                >
                  <Bot className="w-4 h-4 mr-2" />
                  New Conversation
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
