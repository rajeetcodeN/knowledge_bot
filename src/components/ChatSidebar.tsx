import { useState } from "react";
import { Plus, MessageSquare, Database, File, X, Edit2, Trash2, Check, X as XIcon, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { SettingsModal } from "./SettingsModal";

interface Conversation {
  id: string;
  title: string;
  timestamp: Date;
}

interface Document {
  id: string;
  name: string;
  size: string;
  type: 'pdf' | 'doc' | 'txt';
}

interface ChatSidebarProps {
  conversations: Conversation[];
  documents: Document[];
  activeDataSources: Document[];
  activeConversation: string | null;
  activeDocument: string | null;
  webhookUrl: string;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onSelectDocument: (id: string) => void;
  onLoadDocuments: () => void;
  onRemoveDocument: (id: string) => void;
  onAddDocumentToActiveSources?: (id: string) => void;
  onWebhookUrlChange: (url: string) => void;
  onRenameConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onSaveRename: () => void;
  onCancelRename: () => void;
  editingConversation: string | null;
  editingTitle: string;
  setEditingTitle: (title: string) => void;
  getConversationPreview: (id: string) => string;
}

export function ChatSidebar({
  conversations,
  documents,
  activeDataSources,
  activeConversation,
  activeDocument,
  webhookUrl,
  onNewChat,
  onSelectConversation,
  onSelectDocument,
  onLoadDocuments,
  onRemoveDocument,
  onAddDocumentToActiveSources,
  onWebhookUrlChange,
  onRenameConversation,
  onDeleteConversation,
  onSaveRename,
  onCancelRename,
  editingConversation,
  editingTitle,
  setEditingTitle,
  getConversationPreview,
}: ChatSidebarProps) {
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
  const navigate = useNavigate();

  const handleLoadDocuments = async () => {
    setIsLoadingDocuments(true);
    await onLoadDocuments();
    setIsLoadingDocuments(false);
  };

  const handleDataSourceManagement = () => {
    navigate("/data-sources");
  };

  const getFileIcon = (type: string) => {
    return <File className="h-4 w-4" />;
  };

  return (
    <div className="w-full bg-gradient-sidebar border-r border-sidebar-border flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-sidebar-border">
        <h1 className="text-lg font-semibold text-sidebar-foreground">DBT knowledge BOT</h1>
      </div>

      {/* Conversations Section */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="p-4 border-b border-sidebar-border">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium text-sidebar-foreground">Conversations</h2>
          </div>
          
          <Button 
            onClick={onNewChat}
            className="w-full justify-start gap-2 bg-sidebar-primary hover:bg-sidebar-primary/90 text-sidebar-primary-foreground"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </Button>
        </div>

        <ScrollArea className="flex-1 px-4">
          <div className="py-2">
            {conversations.map((conversation) => (
              <div
                key={conversation.id}
                className={cn(
                  "group relative rounded-md mb-1 transition-colors",
                  activeConversation === conversation.id
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                {editingConversation === conversation.id ? (
                  // Editing mode
                  <div className="p-2">
                    <Input
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      className="h-8 text-sm mb-2"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onSaveRename();
                        if (e.key === 'Escape') onCancelRename();
                      }}
                      autoFocus
                    />
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 text-green-500 hover:text-green-400"
                        onClick={onSaveRename}
                      >
                        <Check className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 text-red-500 hover:text-red-400"
                        onClick={onCancelRename}
                      >
                        <XIcon className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  // Normal mode
                  <div
                    className="p-2 cursor-pointer"
                    onClick={() => onSelectConversation(conversation.id)}
                  >
                    <div className="flex items-start gap-2">
                      <MessageSquare className="h-4 w-4 flex-shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-medium">{conversation.title}</p>
                        <p className="text-xs text-muted-foreground mb-1">
                          {conversation.timestamp.toLocaleDateString()}
                        </p>
                        <p className="text-xs text-muted-foreground/70 truncate">
                          {getConversationPreview(conversation.id)}
                        </p>
                      </div>
                    </div>
                    
                    {/* Hover actions */}
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 hover:bg-sidebar-accent/50"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRenameConversation(conversation.id);
                        }}
                        title="Rename conversation"
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 hover:bg-red-500/20 text-red-400 hover:text-red-300"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteConversation(conversation.id);
                        }}
                        title="Delete conversation"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* Documents Section */}
        <div className="border-t border-sidebar-border">
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-medium text-sidebar-foreground">Active Data Sources</h2>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleLoadDocuments}
                  disabled={isLoadingDocuments}
                  className="h-6 w-6 p-0"
                  title="Refresh Documents"
                >
                  <RefreshCw className={`h-3 w-3 ${isLoadingDocuments ? 'animate-spin' : ''}`} />
                </Button>
              </div>
            </div>

            <ScrollArea className="max-h-48">
              <div className="space-y-1">
                {activeDataSources.length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-xs text-muted-foreground">No documents referenced yet</p>
                    <p className="text-xs text-muted-foreground/70">Documents will appear here when referenced in chat</p>
                  </div>
                ) : (
                  activeDataSources.map((doc) => {
                    
                    return (
                      <div
                        key={doc.id}
                        className={cn(
                          "flex items-center gap-2 p-2 rounded-md cursor-pointer transition-colors group",
                          activeDocument === doc.id
                            ? "bg-sidebar-accent text-sidebar-accent-foreground"
                            : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        )}
                        onClick={() => onSelectDocument(doc.id)}
                      >
                        {getFileIcon(doc.type)}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{doc.name}</p>
                          <p className="text-xs text-muted-foreground">{doc.size}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-4 w-4 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveDocument(doc.id);
                          }}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          </div>
        </div>

        {/* Available Documents Section */}
        {documents.length > 0 && (
          <div className="border-t border-sidebar-border">
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-medium text-sidebar-foreground">Available Documents</h2>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDataSourceManagement}
                  className="h-6 w-6 p-0"
                  title="Open Data Source Management"
                >
                  <Database className="h-3 w-3" />
                </Button>
              </div>
              <ScrollArea className="max-h-32">
                <div className="space-y-1">
                  {documents
                    .filter(doc => !activeDataSources.some(activeDoc => activeDoc.id === doc.id))
                    .map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center gap-2 p-2 rounded-md cursor-pointer transition-colors group hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        onClick={() => onSelectDocument(doc.id)}
                      >
                        {getFileIcon(doc.type)}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{doc.name}</p>
                          <p className="text-xs text-muted-foreground">{doc.size}</p>
                        </div>
                        {onAddDocumentToActiveSources && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-4 w-4 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAddDocumentToActiveSources(doc.id);
                            }}
                            title="Add to active sources"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    ))}
                </div>
              </ScrollArea>
            </div>
          </div>
        )}

        {/* Settings Section */}
        <div className="p-4 border-t border-sidebar-border">
          <SettingsModal 
            webhookUrl={webhookUrl}
            onWebhookUrlChange={onWebhookUrlChange}
          />
        </div>
      </div>
    </div>
  );
}