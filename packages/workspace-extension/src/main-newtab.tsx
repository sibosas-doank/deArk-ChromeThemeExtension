import React from 'react';
import ReactDOM from 'react-dom/client';
import { NewTabApp } from './pages/NewTabApp';
import './styles/global.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <NewTabApp />
  </React.StrictMode>
);
