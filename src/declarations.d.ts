/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />
import type { SdnApi } from './shared/types/api';

declare module '*.css';
declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
declare module '*.png' {
  const src: string;
  export default src;
}
declare module '*.jpg' {
  const src: string;
  export default src;
}
declare module '*.svg' {
  const src: string;
  export default src;
}

declare global {
  interface Window {
    sdnApi: SdnApi;
  }
}

export {};
