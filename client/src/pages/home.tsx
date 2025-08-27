import { useState, useEffect, useRef } from "react";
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
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);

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
      // Auto-scroll to bottom after sending message
      setTimeout(() => scrollToBottom(), 100);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send message",
        variant: "destructive",
      });
    },
  });

  // Auto-scroll function - only scroll if user is near bottom
  const scrollToBottom = () => {
    if (messagesEndRef.current && shouldAutoScroll) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  };

  // Check if user is near bottom of scroll area
  const handleScroll = (e: any) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
    setShouldAutoScroll(isNearBottom);
  };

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

  // Auto-scroll when messages change - only if user is at bottom
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        scrollToBottom();
        // Re-focus input after auto-scroll
        const inputElement = document.querySelector('[data-testid="input-message"]') as HTMLInputElement;
        if (inputElement && !messagesLoading && !sendMessageMutation.isPending) {
          inputElement.focus();
        }
      }, 150);
    }
  }, [messages.length, messagesLoading, sendMessageMutation.isPending, shouldAutoScroll]);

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
      return <span className="whitespace-pre-wrap text-sm leading-relaxed">{content}</span>;
    }

    let remainingContent = content;
    const elements: JSX.Element[] = [];

    codeBlocks.forEach((block, index) => {
      const beforeCode = remainingContent.split(block)[0];
      if (beforeCode) {
        elements.push(<span key={`text-${index}`} className="whitespace-pre-wrap text-sm leading-relaxed">{beforeCode}</span>);
      }

      const codeContent = block.replace(/```\w*\n?/g, '').replace(/```$/g, '');
      const isPython = block.toLowerCase().includes('python') || block.includes('def ') || block.includes('import ');

      elements.push(
        <div key={`code-${index}`} className={`my-6 mx-auto max-w-5xl rounded-lg border-2 ${
          isPython ? 'bg-black border-amber-500/40' : 'bg-black border-slate-500/40'
        } shadow-xl backdrop-blur-sm`}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-600/40 bg-black rounded-t-lg">
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${
                isPython ? 'bg-amber-400' : 'bg-emerald-400'
              }`}></div>
              <span className="text-sm font-semibold text-white">{isPython ? 'Python' : 'Code'}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(codeContent)}
              className="h-8 px-3 text-sm hover:bg-slate-700/50 text-white border border-slate-600/40 rounded transition-all cursor-pointer"
            >
              <Copy className="w-4 h-4 mr-2" />
              Copy
            </Button>
          </div>
          <div className="p-5 overflow-x-auto bg-black">
            <pre className={`text-base leading-loose font-mono min-h-[3rem] whitespace-pre-wrap ${
              isPython ? 'text-amber-200' : 'text-slate-100'
            }`} style={{ backgroundColor: 'black', color: isPython ? '#fbbf24' : '#f1f5f9', wordWrap: 'break-word', overflowWrap: 'break-word' }}>
              <code className="block" style={{ backgroundColor: 'transparent' }}>{codeContent}</code>
            </pre>
          </div>
        </div>
      );

      remainingContent = remainingContent.split(block)[1] || '';
    });

    if (remainingContent) {
      elements.push(<span key="remaining" className="whitespace-pre-wrap text-sm leading-relaxed">{remainingContent}</span>);
    }

    return <div>{elements}</div>;
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 pointer-events-none"></div>
      <div className="relative z-10">
      {/* Simplified Header with Model Selection */}
      <header className="border-b border-slate-200/20 bg-gradient-to-r from-card to-card/95 backdrop-blur-md px-4 py-3 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="bg-gradient-to-r from-primary to-accent rounded-lg p-1.5">
              <span className="text-sm font-bold text-white">AC</span>
            </div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">AI Code Assistant</h1>
          </div>
          <Select value={selectedModel} onValueChange={setSelectedModel}>
            <SelectTrigger className="w-48 bg-background/80 backdrop-blur-sm border-slate-300/30 text-sm py-2 rounded-lg hover:bg-background/90 transition-all" data-testid="select-model">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="google/gemini-1.5-pro">
                <div className="flex flex-col">
                  <span className="font-medium">Gemini 2.5 Pro</span>
                  <span className="text-xs text-muted-foreground">Precise response</span>
                </div>
              </SelectItem>
              <SelectItem value="openai/gpt-4o">
                <div className="flex flex-col">
                  <span className="font-medium">GPT-4 Omni</span>
                  <span className="text-xs text-muted-foreground">Fast response</span>
                </div>
              </SelectItem>
              <SelectItem value="deepseek/deepseek-r1">
                <div className="flex flex-col">
                  <span className="font-medium">DeepSeek R1</span>
                  <span className="text-xs text-muted-foreground">Deep research</span>
                </div>
              </SelectItem>
              <SelectItem value="anthropic/claude-3-opus" disabled className="opacity-50 cursor-not-allowed">
                <div className="flex flex-col">
                  <span className="font-medium text-muted-foreground">Claude 3 Opus</span>
                  <span className="text-xs text-muted-foreground">Coming soon</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      {/* Full Width Chat Interface */}
      <main className="h-[calc(100vh-65px)] flex flex-col">
        <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full px-4">

          <ScrollArea className="flex-1 py-4 chat-scroll-area" ref={scrollAreaRef} onScrollCapture={handleScroll}>
            <div className="space-y-6">
              {messages.length === 0 && (
                <div className="text-center py-16">
                  <div className="bg-gradient-to-r from-primary to-accent rounded-xl p-2 w-12 h-12 mx-auto mb-4 shadow-lg">
                    <span className="text-lg font-bold text-white">AC</span>
                  </div>
                  <p className="text-xl text-foreground/90 font-semibold mb-2">Start coding with AI assistance</p>
                  <p className="text-sm text-muted-foreground/80 leading-relaxed max-w-xl mx-auto">Ask anything about programming, get code examples, debug your code, or explore new technologies</p>
                </div>
              )}

              {messages.map((message) => (
                <div key={message.id} className="flex justify-center">
                  <div className="flex items-start gap-4 w-full max-w-5xl px-6">
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 shadow-lg",
                      message.role === "user" ? "bg-gradient-to-r from-primary to-primary/80" : "bg-gradient-to-r from-accent to-accent/80"
                    )}>
                      {message.role === "user" ? (
                        <User className="w-4 h-4 text-primary-foreground" />
                      ) : (
                        <Bot className="w-4 h-4 text-accent-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-base leading-relaxed">
                        {renderMessageContent(message.content)}
                      </div>
                      <p className="text-sm text-muted-foreground mt-2 opacity-70">
                        {formatTimestamp(message.timestamp)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}

              {(messagesLoading || sendMessageMutation.isPending) && (
                <div className="flex justify-center">
                  <div className="flex items-start gap-3 w-full max-w-3xl px-4">
                    <div className="w-6 h-6 bg-gradient-to-r from-accent to-accent/80 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 shadow-md">
                      <Bot className="w-3 h-3 text-accent-foreground" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <div className="flex space-x-1">
                          <div className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse"></div>
                          <div className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                          <div className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                        </div>
                        <p className="text-sm text-muted-foreground">Thinking...</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {/* Invisible element to scroll to */}
              <div ref={messagesEndRef} className="h-1" />
            </div>
          </ScrollArea>

          {/* Enhanced Input Area */}
          <div className="py-4 border-t border-slate-200/20 bg-gradient-to-t from-background/50 to-transparent">
            <div className="flex gap-3 max-w-3xl mx-auto">
              <div className="flex-1 relative">
                <Input
                  type="text"
                  placeholder="Ask me anything about coding..."
                  className="w-full bg-black text-white placeholder:text-gray-400 text-base py-4 px-5 rounded-xl border-2 border-slate-600/50 focus:border-primary/70 focus:bg-black focus:outline-none shadow-lg hover:shadow-xl transition-all cursor-text"
                  style={{ 
                    fontSize: '16px', 
                    lineHeight: '1.5', 
                    backgroundColor: 'black !important', 
                    color: 'white !important',
                    caretColor: 'white'
                  }}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={handleKeyPress}
                  onFocus={(e) => {
                    e.target.style.backgroundColor = 'black';
                    e.target.style.color = 'white';
                  }}
                  onBlur={(e) => {
                    e.target.style.backgroundColor = 'black';
                    e.target.style.color = 'white';
                  }}
                  disabled={messagesLoading || sendMessageMutation.isPending}
                  data-testid="input-message"
                  autoComplete="off"
                />
              </div>
              <Button 
                onClick={handleSendMessage}
                disabled={!messageInput.trim() || messagesLoading || sendMessageMutation.isPending}
                className="px-4 py-3 text-sm rounded-xl bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 shadow-md hover:shadow-lg transition-all hover:scale-105 cursor-pointer"
                size="sm"
                data-testid="button-send-message"
              >
                <Send className="w-4 h-4 mr-1" />
                Send
              </Button>
            </div>
            <p className="text-xs text-muted-foreground/70 mt-2 text-center">
              Press Enter to send • Powered by AI
            </p>
          </div>
        </div>
      </main>
      </div>
    </div>
  );
}