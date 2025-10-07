
import React, { useState, useRef, useCallback } from 'react';
import { AttachedFile } from '../types';
import { Icons } from './Icons';

interface ChatInputProps {
  onSendMessage: (prompt: string, file: AttachedFile | null, useSearch: boolean) => void;
  isLoading: boolean;
}

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
        const result = reader.result as string;
        // remove data:mime/type;base64, prefix
        resolve(result.split(',')[1]);
    };
    reader.onerror = (error) => reject(error);
  });

export const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading }) => {
  const [prompt, setPrompt] = useState('');
  const [attachedFile, setAttachedFile] = useState<AttachedFile | null>(null);
  const [useSearch, setUseSearch] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSendMessage = useCallback(() => {
    if (prompt.trim() || attachedFile) {
      onSendMessage(prompt, attachedFile, useSearch);
      setPrompt('');
      setAttachedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  }, [prompt, attachedFile, useSearch, onSendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 4 * 1024 * 1024) { // 4MB limit
        alert("File size exceeds 4MB limit.");
        return;
      }
      try {
        const base64Data = await fileToBase64(file);
        setAttachedFile({
          name: file.name,
          data: base64Data,
          mimeType: file.type,
        });
      } catch (error) {
        console.error("Error converting file to base64", error);
        alert("Could not process file.");
      }
    }
  };
  
  const handleTextareaInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
      const textarea = e.currentTarget;
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
      setPrompt(textarea.value);
  }

  return (
    <div className="bg-gemini-med-blue p-4 rounded-xl border border-gemini-light-blue/50 shadow-lg w-full max-w-4xl mx-auto">
      {attachedFile && (
        <div className="mb-3 flex items-center justify-between bg-gemini-light-blue/50 p-2 rounded-lg">
          <div className="flex items-center space-x-2">
            <Icons.file className="w-5 h-5 text-gemini-teal" />
            <span className="text-sm text-gemini-gray truncate">{attachedFile.name}</span>
          </div>
          <button
            onClick={() => {
              setAttachedFile(null);
              if (fileInputRef.current) fileInputRef.current.value = '';
            }}
            className="p-1 rounded-full hover:bg-gemini-light-blue transition-colors"
            aria-label="Remove attached file"
          >
            <Icons.close className="w-4 h-4 text-gemini-gray" />
          </button>
        </div>
      )}
      <div className="flex items-end space-x-4">
        <textarea
          ref={textareaRef}
          value={prompt}
          onChange={handleTextareaInput}
          onKeyDown={handleKeyDown}
          placeholder="Enter message here..."
          className="flex-1 bg-transparent resize-none text-gemini-white placeholder-gemini-gray focus:outline-none max-h-48 overflow-y-auto"
          rows={1}
          disabled={isLoading}
        />
        <div className="flex items-center space-x-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            className="p-2 rounded-full hover:bg-gemini-light-blue transition-colors disabled:opacity-50"
            aria-label="Attach file"
          >
            <Icons.paperclip className="w-6 h-6 text-gemini-gray" />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept="image/*"
          />
          <button
            onClick={handleSendMessage}
            disabled={isLoading || (!prompt.trim() && !attachedFile)}
            className="p-2 rounded-full bg-gemini-teal text-gemini-dark-blue hover:bg-opacity-80 transition-colors disabled:bg-gemini-light-blue disabled:text-gemini-gray"
            aria-label="Send message"
          >
            <Icons.send className="w-6 h-6" />
          </button>
        </div>
      </div>
      <div className="mt-3 pt-3 border-t border-gemini-light-blue/50 flex items-center justify-end">
          <label htmlFor="use-search" className="flex items-center cursor-pointer">
              <span className="mr-3 text-sm text-gemini-gray">Use Google Search</span>
              <div className="relative">
                  <input 
                      id="use-search"
                      type="checkbox" 
                      className="sr-only" 
                      checked={useSearch} 
                      onChange={() => setUseSearch(!useSearch)} 
                      disabled={isLoading}
                  />
                  <div className={`block w-10 h-6 rounded-full ${useSearch ? 'bg-gemini-teal' : 'bg-gemini-light-blue'}`}></div>
                  <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${useSearch ? 'translate-x-full' : ''}`}></div>
              </div>
          </label>
      </div>
    </div>
  );
};
