

import React from 'react';
import { Message, Role } from '../types';
import { CodeBlock } from './CodeBlock';
import { Icons } from './Icons';

interface ChatMessageProps {
  message: Message;
}

const parseMessage = (text: string) => {
  if (!text) return null;
  const parts = text.split(/(```[\w\s]*\n[\s\S]*?\n```)/g);
  return parts.map((part, index) => {
    const codeBlockMatch = part.match(/```(\w*)\n([\s\S]*?)\n```/);
    if (codeBlockMatch) {
      const [_, language, code] = codeBlockMatch;
      return <CodeBlock key={index} language={language || 'text'} code={code.trim()} />;
    }
    // Render text with line breaks
    return part.split('\n').map((line, i) => <p key={`${index}-${i}`}>{line}</p>);
  });
};


export const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === Role.USER;

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex items-start gap-3 max-w-2xl ${isUser ? 'flex-row-reverse' : ''}`}>
        <div className={`p-2 rounded-full ${isUser ? 'bg-gemini-teal' : 'bg-gemini-light-blue'}`}>
          {isUser ? <Icons.user className="w-6 h-6 text-gemini-dark-blue" /> : <Icons.gemini className="w-6 h-6 text-gemini-white" />}
        </div>
        <div className={`rounded-lg px-4 py-3 ${isUser ? 'bg-blue-600' : 'bg-gemini-med-blue'}`}>
          <div className="prose prose-invert prose-p:my-1 prose-pre:my-2">
             {message.parts.map((part, index) => {
                if ('text' in part) {
                    return <div key={index}>{parseMessage(part.text)}</div>;
                }
                if ('inlineData' in part) {
                    return (
                        <img
                            key={index}
                            src={`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`}
                            alt="Generated content"
                            className="max-w-full rounded-lg my-2"
                        />
                    );
                }
                return null;
             })}
          </div>
          {message.attachments && message.attachments.length > 0 && (
            <div className="mt-2">
              {message.attachments.map((file, index) => (
                <img key={index} src={`data:${file.mimeType};base64,${file.data}`} alt={file.name} className="max-w-xs rounded-lg mt-2"/>
              ))}
            </div>
          )}
          {message.sources && message.sources.length > 0 && (
            <div className="mt-4 pt-2 border-t border-gemini-light-blue/50">
              <h4 className="text-xs font-semibold text-gemini-gray mb-2 flex items-center">
                <Icons.search className="w-4 h-4 mr-2"/>
                Sources
              </h4>
              <div className="flex flex-col space-y-1">
                {message.sources.map((source, index) => (
                  <a
                    key={index}
                    href={source.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-400 hover:underline truncate"
                  >
                    {index + 1}. {source.title || source.uri}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};