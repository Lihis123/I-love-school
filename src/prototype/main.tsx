import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { KarkkikouruPage } from './KarkkikouruPage';
import '../styles/tokens.css';
import '../styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <KarkkikouruPage />
  </StrictMode>
);
