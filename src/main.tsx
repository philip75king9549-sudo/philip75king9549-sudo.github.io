import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { DbHelper } from './lib/db';

// The current product phase is an interactive prototype. Keep both simulated
// devices on one deterministic local realtime bus until the dedicated backend
// is connected, and discard any unfinished cooperation session from a prior run.
DbHelper.startLocalDemoSession();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
