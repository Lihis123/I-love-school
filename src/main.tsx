import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/tokens.css';
import './styles/global.css';

const root = createRoot(document.getElementById('root')!);

// Hidden development-only arcade gallery: /?arcade=1&subject=pe_mid&grade=5
const showArcadeGallery =
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('arcade');

if (showArcadeGallery) {
  void import('./arcade/ArcadePreview').then(({ ArcadePreview }) => {
    root.render(
      <StrictMode>
        <ArcadePreview />
      </StrictMode>
    );
  });
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
