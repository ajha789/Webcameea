import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Send, Bot, User, Copy } from "lucide-react";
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
      return <span className="whitespace-pre-wrap">{content}</span>;
    }

    let remainingContent = content;
    const elements: JSX.Element[] = [];

    codeBlocks.forEach((block, index) => {
      const beforeCode = remainingContent.split(block)[0];
      if (beforeCode) {
        elements.push(<span key={`text-${index}`} className="whitespace-pre-wrap">{beforeCode}</span>);
      }

      const codeContent = block.replace(/```\w*\n?/g, '').replace(/```$/g, '');
      const isPython = block.toLowerCase().includes('python') || block.includes('def ') || block.includes('import ');
      
      elements.push(
        <div key={`code-${index}`} className={`mt-2 mb-2 rounded-lg border ${
          isPython ? 'bg-yellow-900/20 border-yellow-500/30' : 'bg-gray-800/50 border-gray-600/30'
        }`}>
          <div className="flex items-center justify-between px-3 py-2 border-b border-gray-600/30">
            <span className="text-xs text-gray-400">{isPython ? 'Python' : 'Code'}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(codeContent)}
              className="h-6 px-2 text-xs"
            >
              <Copy className="w-3 h-3 mr-1" />
              Copy
            </Button>
          </div>
          <pre className={`p-3 text-sm overflow-x-auto ${
            isPython ? 'text-yellow-200' : 'text-gray-200'
          }`}>
            <code>{codeContent}</code>
          </pre>
        </div>
      );

      remainingContent = remainingContent.split(block)[1] || '';
    });

    if (remainingContent) {
      elements.push(<span key="remaining" className="whitespace-pre-wrap">{remainingContent}</span>);
    }

    return <div>{elements}</div>;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Simple Header */}
      <header className="border-b border-border bg-card px-6 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">AI Chat</h1>
          <Select value={selectedModel} onValueChange={setSelectedModel}>
            <SelectTrigger className="w-48 bg-background" data-testid="select-model">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="openai/gpt-4o">GPT-4 Omni</SelectItem>
              <SelectItem value="google/gemini-1.5-pro">Gemini 1.5 Pro (Quota Exceeded)</SelectItem>
              <SelectItem value="anthropic/claude-3-opus">Claude 3 Opus (Coming Soon)</SelectItem>
              <SelectItem value="deepseek/deepseek-r1">DeepSeek R1 (Coming Soon)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      {/* Full Screen Chat */}
      <main className="h-[calc(100vh-73px)] flex flex-col">
        <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full px-6">
              
          <ScrollArea className="flex-1 p-6">
            <div className="space-y-6">
              {messages.length === 0 && (
                <div className="text-center py-20">
                  <p className="text-muted-foreground text-lg">Start chatting with AI</p>
                  <p className="text-muted-foreground/70 text-sm mt-2">Ask anything about coding, Python, or programming</p>
                </div>
              )}
              
              {messages.map((message) => (
                <div key={message.id} className={cn(
                  "flex gap-4",
                  message.role === "user" ? "justify-end" : "justify-start"
                )}>
                  <div className={cn(
                    "flex gap-3 max-w-[85%]",
                    message.role === "user" ? "flex-row-reverse" : "flex-row"
                  )}>
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1",
                      message.role === "user" ? "bg-primary" : "bg-accent"
                    )}>
                      {message.role === "user" ? (
                        <User className="w-4 h-4 text-primary-foreground" />
                      ) : (
                        <Bot className="w-4 h-4 text-accent-foreground" />
                      )}
                    </div>
                    <div className={cn(
                      "rounded-lg px-4 py-3",
                      message.role === "user" 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-secondary text-secondary-foreground"
                    )}>
                      <div className="text-sm">
                        {renderMessageContent(message.content)}
                      </div>
                      <p className="text-xs opacity-70 mt-2">
                        {formatTimestamp(message.timestamp)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              
              {(messagesLoading || sendMessageMutation.isPending) && (
                <div className="flex gap-4">
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Bot className="w-4 h-4 text-accent-foreground" />
                  </div>
                  <div className="bg-secondary text-secondary-foreground rounded-lg px-4 py-3">
                    <p className="text-sm typing-animation">Thinking</p>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
              
          <div className="p-4 border-t border-border">
            <div className="flex gap-3">
              <Input
                type="text"
                placeholder="Ask me anything about coding..."
                className="flex-1 bg-black text-white placeholder:text-gray-400"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={handleKeyPress}
                disabled={messagesLoading || sendMessageMutation.isPending}
                data-testid="input-message"
              />
              <Button 
                onClick={handleSendMessage}
                disabled={!messageInput.trim() || messagesLoading || sendMessageMutation.isPending}
                data-testid="button-send-message"
              >
                <Send className="w-4 h-4" />
              </Button>
              <Button 
                variant="outline"
                onClick={handleNewConversation}
                data-testid="button-new-conversation"
              >
                New Chat
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Press Enter to send • Powered by OpenRouter
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
