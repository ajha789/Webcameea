import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import AppHeader from "@/components/app-header";
import ChatSidebar from "@/components/chat-sidebar";
import CodeEditor from "@/components/code-editor";
import FeatureShowcase from "@/components/feature-showcase";
import { useToast } from "@/hooks/use-toast";
import type { Conversation, Message } from "@shared/schema";

export default function Home() {
  const [selectedModel, setSelectedModel] = useState("openai/gpt-4o");
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [codeContent, setCodeContent] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("javascript");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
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

  // Save code snippet mutation
  const saveCodeMutation = useMutation({
    mutationFn: async ({ conversationId, code, language }: { conversationId: string; code: string; language: string }) => {
      const response = await apiRequest("POST", `/api/conversations/${conversationId}/code`, {
        code,
        language,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Code saved",
        description: "Your code snippet has been saved",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save code snippet",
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

  const handleSendMessage = async (content: string) => {
    if (!activeConversationId) {
      // Create new conversation if none exists
      createConversationMutation.mutate({
        title: content.slice(0, 50),
        model: selectedModel,
      });
      return;
    }

    sendMessageMutation.mutate({
      conversationId: activeConversationId,
      content,
      model: selectedModel,
    });
  };

  const handleNewConversation = () => {
    createConversationMutation.mutate({
      title: "New Chat",
      model: selectedModel,
    });
  };

  const handleRunCode = () => {
    if (codeContent.trim() && activeConversationId) {
      saveCodeMutation.mutate({
        conversationId: activeConversationId,
        code: codeContent,
        language: selectedLanguage,
      });
      
      // Simulate code execution
      toast({
        title: "Code executed",
        description: "Your code is running...",
      });
    }
  };

  const handleFormatCode = () => {
    // Simple code formatting (in a real app, you'd use a proper formatter)
    try {
      if (selectedLanguage === "javascript" || selectedLanguage === "typescript") {
        // Basic indentation fix
        const formatted = codeContent
          .split('\n')
          .map(line => line.trim())
          .map((line, index, array) => {
            let indent = 0;
            for (let i = 0; i < index; i++) {
              if (array[i].includes('{') && !array[i].includes('}')) indent++;
              if (array[i].includes('}') && !array[i].includes('{')) indent--;
            }
            if (line.includes('}') && !line.includes('{')) indent--;
            return '  '.repeat(Math.max(0, indent)) + line;
          })
          .join('\n');
        setCodeContent(formatted);
      }
      
      toast({
        title: "Code formatted",
        description: "Your code has been formatted",
      });
    } catch (error) {
      toast({
        title: "Formatting error",
        description: "Could not format the code",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader 
        selectedModel={selectedModel}
        onModelChange={setSelectedModel}
        onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      />
      
      <main className="flex h-[calc(100vh-4rem)]">
        <ChatSidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          messages={messages}
          isLoading={messagesLoading || sendMessageMutation.isPending}
          onSendMessage={handleSendMessage}
          onNewConversation={handleNewConversation}
          onSelectConversation={setActiveConversationId}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          data-testid="chat-sidebar"
        />
        
        <div className="flex-1 flex flex-col">
          <CodeEditor
            code={codeContent}
            onCodeChange={setCodeContent}
            language={selectedLanguage}
            onLanguageChange={setSelectedLanguage}
            onRunCode={handleRunCode}
            onFormatCode={handleFormatCode}
            isRunning={saveCodeMutation.isPending}
            data-testid="code-editor"
          />
          
          <FeatureShowcase />
        </div>
      </main>
    </div>
  );
}
