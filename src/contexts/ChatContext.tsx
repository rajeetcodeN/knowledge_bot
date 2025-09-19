import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { sessionManager } from '@/lib/session';

// Types
interface Conversation {
  id: string;
  title: string;
  timestamp: Date;
}

interface Message {
  id: string;
  content: string;
  images?: string[];
  sender: 'user' | 'ai';
  timestamp: Date;
}

interface Document {
  id: string;
  name: string;
  size: string;
  type: 'pdf' | 'doc' | 'txt';
  content?: string;
  summary?: string;
  url?: string;
  last_modified_date?: string;
  source_url?: string;
}

interface ChatContextType {
  // Chat state
  conversations: Conversation[];
  messages: Message[];
  conversationMessages: Record<string, Message[]>;
  activeConversation: string | null;
  currentSessionId: string;
  
  // Document state
  documents: Document[];
  activeDataSources: Document[];
  activeDocument: string | null;
  
  // UI state
  isLoading: boolean;
  isDocumentPanelCollapsed: boolean;
  
  // Actions
  setConversations: (conversations: Conversation[]) => void;
  setMessages: (messages: Message[]) => void;
  setConversationMessages: (conversationMessages: Record<string, Message[]>) => void;
  setActiveConversation: (id: string | null) => void;
  setCurrentSessionId: (id: string) => void;
  setDocuments: (documents: Document[]) => void;
  setActiveDataSources: (documents: Document[]) => void;
  setActiveDocument: (id: string | null) => void;
  setIsLoading: (loading: boolean) => void;
  setIsDocumentPanelCollapsed: (collapsed: boolean) => void;
  
  // Chat actions
  startNewChat: () => void;
  selectConversation: (id: string) => void;
  addMessage: (message: Message) => void;
  updateConversationTitle: (id: string, title: string) => void;
  deleteConversation: (id: string) => void;
  addDocumentToActiveSources: (documentId: string) => void;
  removeDocumentFromActiveSources: (documentId: string) => void;
  clearDuplicateActiveSources: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const useChatContext = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChatContext must be used within a ChatProvider');
  }
  return context;
};

interface ChatProviderProps {
  children: ReactNode;
}

export const ChatProvider: React.FC<ChatProviderProps> = ({ children }) => {
  // Chat state
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationMessages, setConversationMessages] = useState<Record<string, Message[]>>({});
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string>("");
  
  // Document state
  const [documents, setDocuments] = useState<Document[]>([]);
  const [activeDataSources, setActiveDataSources] = useState<Document[]>([]);
  const [activeDocument, setActiveDocument] = useState<string | null>(null);
  
  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [isDocumentPanelCollapsed, setIsDocumentPanelCollapsed] = useState(false);

  // Initialize session on mount
  React.useEffect(() => {
    const sessionId = sessionManager.getSessionId();
    setCurrentSessionId(sessionId);
    
    // Auto-start a new conversation if none exists
    if (conversations.length === 0) {
      startNewChat();
    }
  }, []);


  const startNewChat = useCallback(() => {
    // Save current messages to the previous conversation
    if (activeConversation && messages.length > 0) {
      setConversationMessages(prev => ({
        ...prev,
        [activeConversation]: messages
      }));
    }
    
    // Generate new session
    const newSessionId = sessionManager.createNewSession();
    setCurrentSessionId(newSessionId);
    
    // Create new conversation
    const newConversation: Conversation = {
      id: newSessionId,
      title: "New Conversation",
      timestamp: new Date(),
    };
    
    setConversations(prev => [newConversation, ...prev]);
    setActiveConversation(newSessionId);
    setMessages([]);
    setActiveDataSources([]);
    setActiveDocument(null);
    
    setConversationMessages(prev => ({
      ...prev,
      [newSessionId]: []
    }));
    
    sessionManager.updateActivity();
  }, [activeConversation, messages, conversations.length]);

  const selectConversation = useCallback((id: string) => {
    // Save current messages to the previous conversation
    if (activeConversation && messages.length > 0) {
      setConversationMessages(prev => ({
        ...prev,
        [activeConversation]: messages
      }));
    }
    
    setActiveConversation(id);
    setCurrentSessionId(id);
    
    // Load messages for the selected conversation
    const conversationMsgs = conversationMessages[id] || [];
    setMessages(conversationMsgs);
    
    // Restore active data sources for this conversation
    const allActiveDocs: Document[] = [];
    conversationMsgs.forEach(msg => {
      if (msg.sender === 'ai') {
        documents.forEach(doc => {
          // Simple name matching - check if document name appears in the AI response
          if (msg.content.toLowerCase().includes(doc.name.toLowerCase()) && 
              !allActiveDocs.some(activeDoc => activeDoc.id === doc.id)) {
            allActiveDocs.push(doc);
          }
        });
      }
    });
    setActiveDataSources(allActiveDocs);
  }, [activeConversation, messages, conversationMessages, documents]);

  const addMessage = useCallback((message: Message) => {
    setMessages(prev => [...prev, message]);
    
    // Update conversation messages
    if (activeConversation) {
      setConversationMessages(prev => ({
        ...prev,
        [activeConversation]: [...(prev[activeConversation] || []), message]
      }));
    }
    
    // Check for document references in AI messages
    if (message.sender === 'ai') {
      // Debug logging
      console.log('Checking AI message for document references:', message.content);
      console.log('Available documents:', documents.map(d => d.name));
      
      // Step 1: Collect ALL matching documents first
      const sanitizeString = (str: string) => {
        if (!str) return '';
        return str
          .toLowerCase()                         // 1. Convert to lowercase
          .trim()                                // 2. Remove leading/trailing whitespace
          .replace(/[\s\-_–]+/g, ' ')            // 3. Replace multiple spaces, hyphens, and dashes with a single space
          .replace(/[^\w\s]/g, '');              // 4. Remove all remaining non-word characters (like punctuation)
      };
      
      const matchedDocs = documents.filter(doc => {
        const sanitizedAiMessage = sanitizeString(message.content);
        const sanitizedDocName = sanitizeString(doc.name);
        const docNameNoExt = sanitizedDocName.replace(/\.(pdf|docx?|md)$/, '');

        const isNameMatch = docNameNoExt ? sanitizedAiMessage.includes(docNameNoExt) : false;

        // You might need to implement getGoogleDocId if it's not available here
        // For now, we'll assume it's not essential or available in this context.
        // const docId = getGoogleDocId(doc.url);
        // const isUrlMatch = docId ? sanitizedAiMessage.includes(docId) : false;

        return isNameMatch; // || isUrlMatch;
      });

      console.log('Matched documents:', matchedDocs.map(d => d.name));

      // Step 2: Filter for only the unique new documents to add
      const uniqueNewDocs = matchedDocs.filter(
        (doc, index, self) =>
          !activeDataSources.some(activeDoc => activeDoc.id === doc.id) &&
          index === self.findIndex(d => d.id === doc.id)
      );

      console.log('New active docs to add:', uniqueNewDocs.map(d => d.name));

      if (uniqueNewDocs.length > 0) {
        // Step 3: Intelligently select the BEST document for the preview (longest name)
        const bestDocForPreview = uniqueNewDocs.reduce((best, current) =>
          current.name.length > best.name.length ? current : best
        );

        console.log('Auto-selecting document for preview:', bestDocForPreview.name);
        console.log('Document ID for preview:', bestDocForPreview.id);
        
        // Only set active document if it has a valid ID
        if (bestDocForPreview.id) {
          setActiveDocument(bestDocForPreview.id);
        } else {
          console.warn('Cannot set active document - no valid ID found');
        }

        // Step 4: Update the active sources list with all new unique docs
        setActiveDataSources(prevDocs => [...prevDocs, ...uniqueNewDocs]);
        console.log('Updated active data sources with new documents');
      }
    }
  }, [activeConversation, activeDataSources, documents, activeDocument]);

  const updateConversationTitle = useCallback((id: string, title: string) => {
    setConversations(prev => 
      prev.map(conv => 
        conv.id === id ? { ...conv, title } : conv
      )
    );
  }, []);

  const deleteConversation = useCallback((id: string) => {
    setConversations(prev => prev.filter(conv => conv.id !== id));
    
    // Clear conversation messages
    setConversationMessages(prev => {
      const newMessages = { ...prev };
      delete newMessages[id];
      return newMessages;
    });
    
    // If this was the active conversation, start a new one
    if (activeConversation === id) {
      startNewChat();
    }
  }, [activeConversation, startNewChat]);

  const addDocumentToActiveSources = useCallback((documentId: string) => {
    const document = documents.find(doc => doc.id === documentId);
    if (document && !activeDataSources.some(doc => doc.id === documentId)) {
      setActiveDataSources(prev => [...prev, document]);
      console.log(`Manually added document "${document.name}" to active sources`);
    }
  }, [documents, activeDataSources]);

  const removeDocumentFromActiveSources = useCallback((documentId: string) => {
    setActiveDataSources(prev => prev.filter(doc => doc.id !== documentId));
    const document = documents.find(doc => doc.id === documentId);
    if (document) {
      console.log(`Removed document "${document.name}" from active sources`);
    }
  }, [documents]);

  const clearDuplicateActiveSources = useCallback(() => {
    setActiveDataSources(prev => {
      const unique = prev.filter((doc, index, self) => 
        index === self.findIndex(d => d.id === doc.id)
      );
      if (unique.length !== prev.length) {
        console.log(`Removed ${prev.length - unique.length} duplicate documents from active sources`);
      }
      return unique;
    });
  }, []);

  const value: ChatContextType = {
    // State
    conversations,
    messages,
    conversationMessages,
    activeConversation,
    currentSessionId,
    documents,
    activeDataSources,
    activeDocument,
    isLoading,
    isDocumentPanelCollapsed,
    
    // Setters
    setConversations,
    setMessages,
    setConversationMessages,
    setActiveConversation,
    setCurrentSessionId,
    setDocuments,
    setActiveDataSources,
    setActiveDocument,
    setIsLoading,
    setIsDocumentPanelCollapsed,
    
    // Actions
    startNewChat,
    selectConversation,
    addMessage,
    updateConversationTitle,
    deleteConversation,
    addDocumentToActiveSources,
    removeDocumentFromActiveSources,
    clearDuplicateActiveSources,
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};
