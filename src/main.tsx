import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import { Theme } from '@astryxdesign/core/theme';
import { ToastViewport } from '@astryxdesign/core/Toast';
import { themes, defaultThemeSlug } from './astryx-themes';
import './brand/brand.css';
import App from './App';
import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import ptPT from '@astryxdesign/core/locales/pt-PT.generated.js';
import { StoreProvider } from './lib/store';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <InternationalizationProvider locale="pt-PT" messages={{ 'pt-PT': ptPT }}>
    <Theme theme={themes[defaultThemeSlug]}>
      <StoreProvider>
        <App />
      </StoreProvider>
      <ToastViewport position="bottomEnd" />
    </Theme>
    </InternationalizationProvider>
  </StrictMode>,
);
