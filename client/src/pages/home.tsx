
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, Bot, User, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Conversation, Message } from "@shared/schema";

export default function Home() {
  const [selectedModel, setSelectedModel] = useState("google/gemini-1.5-pro");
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

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: "Code copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Could not copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const extractCodeFromMessage = (content: string) => {
    const codeBlocks = content.match(/```[\s\S]*?```/g);
    return codeBlocks || [];
  };

  const renderMessageContent = (content: string) => {
    const codeBlocks = extractCodeFromMessage(content);
    if (codeBlocks.length === 0) {
      return <span className="whitespace-pre-wrap text-base leading-relaxed">{content}</span>;
    }

    let remainingContent = content;
    const elements: JSX.Element[] = [];

    codeBlocks.forEach((block, index) => {
      const beforeCode = remainingContent.split(block)[0];
      if (beforeCode) {
        elements.push(<span key={`text-${index}`} className="whitespace-pre-wrap text-base leading-relaxed">{beforeCode}</span>);
      }

      const codeContent = block.replace(/```\w*\n?/g, '').replace(/```$/g, '');
      const isPython = block.toLowerCase().includes('python') || block.includes('def ') || block.includes('import ');
      
      elements.push(
        <div key={`code-${index}`} className={`mt-4 mb-4 rounded-xl border-2 ${
          isPython ? 'bg-yellow-900/20 border-yellow-500/30' : 'bg-gray-800/50 border-gray-600/30'
        }`}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-600/30">
            <span className="text-sm font-medium text-gray-300">{isPython ? 'Python' : 'Code'}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(codeContent)}
              className="h-8 px-3 text-sm hover:bg-gray-700/50"
            >
              <Copy className="w-4 h-4 mr-2" />
              Copy
            </Button>
          </div>
          <pre className={`p-4 text-base overflow-x-auto ${
            isPython ? 'text-yellow-100' : 'text-gray-100'
          }`}>
            <code>{codeContent}</code>
          </pre>
        </div>
      );

      remainingContent = remainingContent.split(block)[1] || '';
    });

    if (remainingContent) {
      elements.push(<span key="remaining" className="whitespace-pre-wrap text-base leading-relaxed">{remainingContent}</span>);
    }

    return <div>{elements}</div>;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Simplified Header with Model Selection */}
      <header className="border-b border-border bg-card px-8 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-bold text-primary">AI Code Assistant</h1>
          <Select value={selectedModel} onValueChange={setSelectedModel}>
            <SelectTrigger className="w-64 bg-background text-lg py-3" data-testid="select-model">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="google/gemini-1.5-pro">Gemini 2.5 Pro</SelectItem>
              <SelectItem value="openai/gpt-4o">GPT-4 Omni</SelectItem>
              <SelectItem value="anthropic/claude-3-opus">Claude 3 Opus</SelectItem>
              <SelectItem value="deepseek/deepseek-r1">DeepSeek R1</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      {/* Full Width Chat Interface */}
      <main className="h-[calc(100vh-89px)] flex flex-col">
        <div className="flex-1 flex flex-col max-w-6xl mx-auto w-full px-8">
              
          <ScrollArea className="flex-1 py-8">
            <div className="space-y-8">
              {messages.length === 0 && (
                <div className="text-center py-32">
                  <Bot className="w-16 h-16 text-primary mx-auto mb-6" />
                  <p className="text-2xl text-muted-foreground font-medium">Start coding with AI assistance</p>
                  <p className="text-lg text-muted-foreground/70 mt-3">Ask anything about programming, get code examples, or debug your code</p>
                </div>
              )}
              
              {messages.map((message) => (
                <div key={message.id} className={cn(
                  "flex gap-6",
                  message.role === "user" ? "justify-end" : "justify-start"
                )}>
                  <div className={cn(
                    "flex gap-4 max-w-[90%]",
                    message.role === "user" ? "flex-row-reverse" : "flex-row"
                  )}>
                    <div className={cn(
                      "w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 mt-1",
                      message.role === "user" ? "bg-primary" : "bg-accent"
                    )}>
                      {message.role === "user" ? (
                        <User className="w-6 h-6 text-primary-foreground" />
                      ) : (
                        <Bot className="w-6 h-6 text-accent-foreground" />
                      )}
                    </div>
                    <div className={cn(
                      "rounded-2xl px-6 py-4",
                      message.role === "user" 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-secondary text-secondary-foreground"
                    )}>
                      <div className="text-base">
                        {renderMessageContent(message.content)}
                      </div>
                      <p className="text-sm opacity-70 mt-3">
                        {formatTimestamp(message.timestamp)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              
              {(messagesLoading || sendMessageMutation.isPending) && (
                <div className="flex gap-6">
                  <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Bot className="w-6 h-6 text-accent-foreground" />
                  </div>
                  <div className="bg-secondary text-secondary-foreground rounded-2xl px-6 py-4">
                    <p className="text-base typing-animation">Thinking</p>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
              
          {/* Enhanced Input Area */}
          <div className="py-6 border-t border-border">
            <div className="flex gap-4">
              <Input
                type="text"
                placeholder="Ask me anything about coding, programming, or development..."
                className="flex-1 bg-black text-white placeholder:text-gray-400 text-lg py-4 px-6 rounded-xl border-2 border-gray-600 focus:border-primary"
                style={{ fontSize: '18px', lineHeight: '1.5' }}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={handleKeyPress}
                disabled={messagesLoading || sendMessageMutation.isPending}
                data-testid="input-message"
              />
              <Button 
                onClick={handleSendMessage}
                disabled={!messageInput.trim() || messagesLoading || sendMessageMutation.isPending}
                className="px-8 py-4 text-lg rounded-xl"
                size="lg"
                data-testid="button-send-message"
              >
                <Send className="w-5 h-5 mr-2" />
                Send
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mt-3 text-center">
              Press Enter to send • Powered by multiple AI models
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
