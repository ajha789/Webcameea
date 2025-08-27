import { useState } from "react";
import { Search, Plus, User, Bot, Copy, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { Conversation, Message } from "@shared/schema";

interface ChatSidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: Message[];
  isLoading: boolean;
  onSendMessage: (content: string) => void;
  onNewConversation: () => void;
  onSelectConversation: (id: string) => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function ChatSidebar({
  conversations,
  activeConversationId,
  messages,
  isLoading,
  onSendMessage,
  onNewConversation,
  onSelectConversation,
  isMobileOpen,
  onCloseMobile,
}: ChatSidebarProps) {
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  const handleSendMessage = () => {
    if (messageInput.trim()) {
      onSendMessage(messageInput);
      setMessageInput("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      handleSendMessage();
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied to clipboard",
        description: "Code copied successfully",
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
    const codeMatch = content.match(/```[\s\S]*?```/);
    return codeMatch ? codeMatch[0].replace(/```\w*\n?/g, '').replace(/```$/g, '') : content;
  };

  const formatTimestamp = (timestamp: Date | null) => {
    if (!timestamp) return "";
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} hour${Math.floor(minutes / 60) > 1 ? 's' : ''} ago`;
    return timestamp.toLocaleDateString();
  };

  return (
    <>
      {/* Mobile overlay */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden" 
          onClick={onCloseMobile}
        />
      )}
      
      <div className={cn(
        "w-full md:w-96 border-r border-border bg-card flex flex-col",
        "md:relative fixed inset-y-0 left-0 z-50 transform transition-transform",
        isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}>
        {/* Chat Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">AI Assistant</h2>
            <Button 
              variant="ghost" 
              size="sm" 
              className="hover-lift" 
              onClick={onNewConversation}
              data-testid="button-new-conversation"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          
          {/* Search */}
          <div className="relative">
            <Input
              type="text"
              placeholder="Search conversations..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="input-search"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          </div>
        </div>

        {/* Chat Messages */}
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {messages.map((message) => (
              <div key={message.id} className="flex items-start space-x-3">
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                    message.role === "user" ? "bg-green-500" : "bg-gray-400"
                  )}
                >
                  {message.role === "user" ? (
                    <User className="w-4 h-4 text-white" />
                  ) : (
                    <Bot className="w-4 h-4 text-white" />
                  )}
                </div>
                <div className="flex-1">
                  <div
                    className={cn(
                      "rounded-lg px-4 py-2 max-w-xs",
                      message.role === "user"
                        ? "bg-green-100 text-gray-800"
                        : "bg-gray-100 text-gray-800"
                    )}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    {message.role === "assistant" && message.content.includes("```") && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-2 text-xs flex items-center space-x-1"
                        onClick={() => copyToClipboard(extractCodeFromMessage(message.content))}
                        data-testid="button-copy-code"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy code</span>
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatTimestamp(message.timestamp)}
                  </p>
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-accent-foreground" />
                </div>
                <div className="flex-1">
                  <div className="bg-secondary text-secondary-foreground rounded-lg px-4 py-2">
                    <p className="text-sm typing-animation">Thinking</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Chat Input */}
        <div className="p-4 border-t border-border">
          <div className="flex space-x-2">
            <Input
              type="text"
              placeholder="Ask me anything about coding..."
              className="flex-1"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyDown={handleKeyPress}
              disabled={isLoading}
              data-testid="input-message"
            />
            <Button 
              onClick={handleSendMessage}
              disabled={!messageInput.trim() || isLoading}
              className="hover-lift"
              data-testid="button-send-message"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline ml-2">Send</span>
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Press Ctrl+Enter to send • Max 500 tokens
          </p>
        </div>
      </div>
    </>
  );
}
