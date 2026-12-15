/// <reference types="vite/client" />

declare module 'socketcluster-client';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface Window {
  __silicaInstallPrompt?: BeforeInstallPromptEvent;
}

interface Navigator {
  standalone?: boolean;
}
