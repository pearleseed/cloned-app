/// <reference types="vite-plus/client" />

// Frontend env (see .env.example)
interface ImportMetaEnv {
  readonly VITE_RAG_API_URL?: string;
  readonly VITE_ENABLE_INDEXEDDB_CACHE?: string;
}

// Declare CSV module types
declare module "*.csv?raw" {
  const content: string;
  export default content;
}

declare module "*.csv" {
  const content: string;
  export default content;
}

// Declare Markdown module types
declare module "*.md?raw" {
  const content: string;
  export default content;
}

declare module "*.md" {
  const content: string;
  export default content;
}
