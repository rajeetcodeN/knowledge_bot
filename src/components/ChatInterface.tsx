import React, { useState, useRef, useEffect } from "react";
import { Send, Maximize2, X, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { InteractiveImage } from "./InteractiveImage";

interface Message {
  id: string;
  content: string;
  images?: string[];
  sender: 'user' | 'ai';
  timestamp: Date;
}

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
  onClearChat: () => void;
  isLoading?: boolean;
  onDocumentClick?: (documentName: string) => void;
}

export function ChatInterface({ messages, onSendMessage, onClearChat, isLoading = false, onDocumentClick }: ChatInterfaceProps) {
  const [input, setInput] = useState("");
  const [maximizedImage, setMaximizedImage] = useState<string | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    // Ensure chat input is focused and scrolled to bottom on new chat
    if (inputRef.current && messages.length === 0) {
      inputRef.current.focus();
    }
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleClearChat = () => {
    onClearChat();
    toast.success("Chat cleared");
  };

  // Function to detect document links and create clickable elements
  const createDocumentLink = (text: string) => {
    if (!onDocumentClick) return text;
    
    // Pattern to match document names (e.g., "DATA loader Documentation", "constitution.pdf", etc.)
    const documentPattern = /(\b[A-Z][a-zA-Z\s]+(?:Documentation|Document|Guide|Manual|PDF|pdf|doc|docx)\b)/gi;
    
    return text.split(documentPattern).map((part, index) => {
      if (documentPattern.test(part)) {
        return (
          <button
            key={index}
            onClick={() => onDocumentClick(part.trim())}
            className="text-blue-400 hover:text-blue-300 underline cursor-pointer bg-blue-500/10 hover:bg-blue-500/20 px-1 py-0.5 rounded transition-colors"
          >
            {part}
          </button>
        );
      }
      return part;
    });
  };

  return (
    <div className="flex-1 flex flex-col bg-background h-full">
      {/* Messages Area */}
      <ScrollArea className="flex-1 min-h-0" ref={scrollAreaRef}>
        <div className="w-full">
          {messages.length === 0 ? (
            <div className="text-center text-muted-foreground py-12 px-8">
              <div className="text-lg mb-2">Welcome to RAG Assistant</div>
              <p>Start a conversation by asking questions about your documents.</p>
            </div>
          ) : (
            <div className="space-y-8 px-8 py-6">
              {messages.map((message) => (
                <div key={message.id} className="w-full">
                  {message.sender === 'user' ? (
                    // User message with bubble
                    <div className="flex justify-end mb-4">
                      <div className="max-w-[70%] rounded-lg p-4 shadow-card bg-chat-user text-chat-user-foreground">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 bg-chat-user-foreground text-chat-user">
                            U
                          </div>
                          <div className="flex-1">
                            <div className="whitespace-pre-wrap">{message.content}</div>
                            <div className="text-xs text-muted-foreground mt-2">
                              {message.timestamp.toLocaleTimeString()}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    // AI response - document-like layout
                    <div className="w-full">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold bg-gradient-primary text-white">
                          AI
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {message.timestamp.toLocaleTimeString()}
                        </div>
                      </div>
                      
                      {/* AI Response Content - Full Width */}
                      <div className="prose prose-sm max-w-none text-foreground">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          rehypePlugins={[rehypeRaw]}
                          components={{
                            img: ({ node, ...props }) => <InteractiveImage {...props} />,
                            a: ({ href, children, ...props }) => (
                              <a 
                                href={href} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-400 hover:text-blue-300 underline"
                                {...props}
                              >
                                {children}
                              </a>
                            ),
                            code: ({ children, className, ...props }) => {
                              const isInline = !className;
                              return isInline ? (
                                <code className="bg-muted px-1 py-0.5 rounded text-sm" {...props}>
                                  {children}
                                </code>
                              ) : (
                                <pre className="bg-muted p-3 rounded-lg overflow-x-auto">
                                  <code className={className} {...props}>
                                    {children}
                                  </code>
                                </pre>
                              );
                            },
                            pre: ({ children, ...props }) => (
                              <pre className="bg-muted p-3 rounded-lg overflow-x-auto" {...props}>
                                {children}
                              </pre>
                            ),
                            h1: ({ children, ...props }) => (
                              <h1 className="text-2xl font-bold text-foreground mb-4 mt-6 first:mt-0" {...props}>
                                {children}
                              </h1>
                            ),
                            h2: ({ children, ...props }) => (
                              <h2 className="text-xl font-semibold text-foreground mb-3 mt-5 first:mt-0" {...props}>
                                {children}
                              </h2>
                            ),
                            h3: ({ children, ...props }) => (
                              <h3 className="text-lg font-medium text-foreground mb-2 mt-4 first:mt-0" {...props}>
                                {children}
                              </h3>
                            ),
                            p: ({ children, ...props }) => {
                              // Check if this paragraph contains an image
                              const hasImage = React.Children.toArray(children).some(child => 
                                React.isValidElement(child) && child.type === 'img'
                              );
                              
                              const Tag = hasImage ? 'div' : 'div';
                              
                              return (
                                <Tag className="text-foreground mb-3 leading-relaxed" {...props}>
                                  {typeof children === 'string' ? createDocumentLink(children) : children}
                                </Tag>
                              );
                            },
                            ul: ({ children, ...props }) => (
                              <ul className="list-disc list-inside text-foreground mb-3 space-y-1" {...props}>
                                {children}
                              </ul>
                            ),
                            ol: ({ children, ...props }) => (
                              <ol className="list-decimal list-inside text-foreground mb-3 space-y-1" {...props}>
                                {children}
                              </ol>
                            ),
                            li: ({ children, ...props }) => (
                              <li className="text-foreground" {...props}>
                                {children}
                              </li>
                            ),
                            blockquote: ({ children, ...props }) => (
                              <blockquote className="border-l-4 border-primary pl-4 italic text-muted-foreground mb-3" {...props}>
                                {children}
                              </blockquote>
                            ),
                          }}
                        >
                          {message.content}
                        </ReactMarkdown>
                      </div>

                      {/* Images */}
                      {message.images && message.images.length > 0 && (
                        <div className="grid gap-4 grid-cols-1 mt-4">
                          {message.images.map((imageUrl, index) => (
                            <div
                              key={index}
                              className="relative group cursor-pointer rounded-md overflow-hidden border border-document-border"
                              onClick={() => setMaximizedImage(imageUrl)}
                            >
                              <img
                                src={imageUrl}
                                alt={`Response image ${index + 1}`}
                                className="w-full h-auto max-h-64 object-contain bg-document"
                              />
                              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button
                                  size="sm"
                                  className="h-6 w-6 p-0 bg-black/50 hover:bg-black/70 text-white"
                                >
                                  <Maximize2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {/* Loading indicator */}
              {isLoading && (
                <div className="w-full">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold bg-gradient-primary text-white">
                      AI
                    </div>
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input Area - Fixed at bottom */}
      <div className="p-4 border-t border-border bg-card flex-shrink-0">
        <form onSubmit={handleSubmit} className="w-full">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your documents..."
              className="flex-1 bg-background"
              disabled={isLoading}
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClearChat}
              disabled={messages.length === 0}
              title="Clear chat"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <Button 
              type="submit" 
              disabled={!input.trim() || isLoading}
              className="bg-gradient-primary hover:opacity-90"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Press Enter to send, Shift+Enter for new line
          </p>
        </form>
      </div>

      {/* Image Lightbox */}
      {maximizedImage && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setMaximizedImage(null)}
        >
          <div className="relative max-w-full max-h-full">
            <Button
              size="sm"
              className="absolute -top-10 right-0 bg-white/10 hover:bg-white/20 text-white"
              onClick={() => setMaximizedImage(null)}
            >
              <X className="h-4 w-4" />
            </Button>
            <img
              src={maximizedImage}
              alt="Maximized view"
              className="max-w-full max-h-full object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
}