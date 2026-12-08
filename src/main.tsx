import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SettingsProvider } from './features/settings/SettingsContext';
import { I18nProvider } from './i18n';
import { AppRouter } from './app/router';

import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import './styles/tokens.css';
import './styles/app.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Không tìm thấy #root element');

createRoot(rootElement).render(
  <StrictMode>
    <SettingsProvider>
      <I18nProvider>
        <AppRouter />
      </I18nProvider>
    </SettingsProvider>
  </StrictMode>,
);
