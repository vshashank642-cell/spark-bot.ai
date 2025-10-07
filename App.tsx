

import React, { useState, useRef, useEffect } from 'react';
import { ChatInput } from './components/ChatInput';
import { ChatMessage } from './components/ChatMessage';
import { Chat, GoogleGenAI } from '@google/genai';
import { Message, Role, AttachedFile, GroundingSource, Part } from './types';
import { Icons } from './components/Icons';

const initialMessage: Message = {
  role: Role.MODEL,
  parts: [{ text: "My name is Spark Bot, developed by Shashank Verma, a student of Baldwin Academy." }],
};

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const chatRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      chatRef.current = ai.chats.create({
        model: 'gemini-2.5-flash',
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to initialize Gemini AI. Check API Key.');
      console.error(e);
    }
  }, []);
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleNewChat = () => {
    if (window.confirm("Are you sure you want to start a new chat? Your current conversation will be lost.")) {
      setMessages([initialMessage]);
      setError(null);
    }
  };

  const sendMessage = async (prompt: string, attachedFile: AttachedFile | null, useSearch: boolean) => {
    if (isLoading || (!prompt.trim() && !attachedFile)) return;

    setIsLoading(true);
    setError(null);

    const userMessage: Message = {
      role: Role.USER,
      parts: [{ text: prompt }],
      ...(attachedFile && {
        attachments: [{
          name: attachedFile.name,
          data: attachedFile.data,
          mimeType: attachedFile.mimeType,
        }],
      }),
    };
    setMessages(prev => [...prev, userMessage]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

      // Check if the prompt is for image generation (and no file is attached)
      const isImagePrompt = /^(generate|create|draw|paint|imagine)\b/i.test(prompt.trim()) && !attachedFile;

      if (isImagePrompt) {
        // Handle image generation
        setMessages(prev => [...prev, { role: Role.MODEL, parts: [{ text: '' }] }]); // Add a placeholder
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: {
              numberOfImages: 1,
              outputMimeType: 'image/png',
            },
        });
        
        const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
        
        const modelMessage: Message = {
            role: Role.MODEL,
            parts: [{
                inlineData: {
                    mimeType: 'image/png',
                    data: base64ImageBytes,
                },
            }],
        };
        // Replace the placeholder with the actual image message
        setMessages(prev => [...prev.slice(0, -1), modelMessage]);

      } else {
        // Handle text generation
        if (!chatRef.current) {
          throw new Error("Chat session not initialized.");
        }
        
        const modelParts: Part[] = [{ text: prompt }];

        if (attachedFile) {
          modelParts.push({
            inlineData: {
              mimeType: attachedFile.mimeType,
              data: attachedFile.data,
            },
          });
        }

        const stream = await ai.models.generateContentStream({
          model: 'gemini-2.5-flash',
          contents: { role: 'user', parts: modelParts },
          config: {
            ...(useSearch && { tools: [{ googleSearch: {} }] }),
          },
        });

        let currentModelMessage: Message = { role: Role.MODEL, parts: [{ text: '' }], sources: [] };
        setMessages(prev => [...prev, currentModelMessage]);

        for await (const chunk of stream) {
          const chunkText = chunk.text;
          const groundingMetadata = chunk.candidates?.[0]?.groundingMetadata;

          const textPart = currentModelMessage.parts[0];
          if ('text' in textPart) {
            textPart.text += chunkText;
          }

          if (groundingMetadata?.groundingChunks) {
            const sources: GroundingSource[] = groundingMetadata.groundingChunks
              .map((gChunk: any) => ({
                uri: gChunk.web?.uri,
                title: gChunk.web?.title,
              }))
              .filter((source: GroundingSource) => source.uri);
            
            currentModelMessage.sources = [...(currentModelMessage.sources || []), ...sources]
              .filter((source, index, self) => index === self.findIndex(s => s.uri === source.uri)); // Unique sources
          }
          
          setMessages(prev => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1] = { ...currentModelMessage };
            return newMessages;
          });
        }
      }
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'An unexpected error occurred.';
      setError(errorMessage);
      const errorMsg = { role: Role.MODEL, parts: [{ text: `Error: ${errorMessage}` }] }
      // If there was a placeholder, replace it. Otherwise, add the error.
      setMessages(prev => {
        const lastMessage = prev[prev.length - 1];
        if (lastMessage.role === Role.MODEL && lastMessage.parts.length === 1 && 'text' in lastMessage.parts[0] && lastMessage.parts[0].text === '') {
          return [...prev.slice(0,-1), errorMsg];
        }
        return [...prev, errorMsg]
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gemini-dark-blue text-gemini-white font-sans">
       <header className="bg-gemini-med-blue/50 backdrop-blur-sm p-4 border-b border-gemini-light-blue/50 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center">
            <Icons.gemini className="w-8 h-8 mr-3 text-gemini-teal" />
            <h1 className="text-2xl font-bold tracking-wider">Spark Bot.ai</h1>
          </div>
          <button
            onClick={handleNewChat}
            className="flex items-center space-x-2 px-3 py-2 bg-gemini-light-blue hover:bg-opacity-80 transition-colors rounded-lg text-sm font-semibold"
            aria-label="Start a new chat"
          >
            <Icons.plus className="w-5 h-5" />
            <span>New Chat</span>
          </button>
      </header>
      <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        {messages.map((msg, index) => (
          <ChatMessage key={index} message={msg} />
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gemini-med-blue rounded-lg p-3 max-w-2xl animate-pulse flex items-center space-x-2">
               <Icons.gemini className="w-6 h-6 animate-spin"/>
               <span className="text-gemini-gray">Spark Bot.ai is thinking...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>
      {error && (
        <div className="px-4 pb-2 text-red-400">
          <p><strong>Error:</strong> {error}</p>
        </div>
      )}
      <footer className="p-4 md:p-6 bg-gemini-dark-blue sticky bottom-0">
        <ChatInput onSendMessage={sendMessage} isLoading={isLoading} />
      </footer>
    </div>
  );
};

export default App;