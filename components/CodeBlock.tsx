
import React, { useState } from 'react';
import { Icons } from './Icons';

interface CodeBlockProps {
  language: string;
  code: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="bg-gemini-dark-blue/70 rounded-lg my-4 overflow-hidden border border-gemini-light-blue/50">
      <div className="flex justify-between items-center px-4 py-2 bg-gemini-light-blue/30">
        <span className="text-xs font-mono text-gemini-gray">{language}</span>
        <button onClick={handleCopy} className="flex items-center text-xs text-gemini-gray hover:text-gemini-white transition-colors">
          {copied ? (
            <>
              <Icons.check className="w-4 h-4 mr-1 text-gemini-teal" />
              Copied!
            </>
          ) : (
            <>
              <Icons.copy className="w-4 h-4 mr-1" />
              Copy code
            </>
          )}
        </button>
      </div>
      <pre className="p-4 text-sm overflow-x-auto">
        <code className={`language-${language}`}>{code}</code>
      </pre>
    </div>
  );
};
