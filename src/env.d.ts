/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_USE_MOCKS?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_AZURE_CLIENT_ID?: string;
  readonly VITE_AZURE_TENANT?: string;
  readonly VITE_API_SCOPE?: string;
  readonly VITE_PUSH_PUBLIC_KEY?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv }
