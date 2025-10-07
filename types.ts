

export enum Role {
  USER = 'user',
  MODEL = 'model',
}

export type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

export interface AttachedFile {
  name: string;
  data: string; // base64 encoded
  mimeType: string;
}

export interface GroundingSource {
    uri: string;
    title: string;
}

export interface Message {
  role: Role;
  parts: Part[];
  attachments?: AttachedFile[];
  sources?: GroundingSource[];
}