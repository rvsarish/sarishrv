import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './app';
import './styles/foundations.css';
import './styles/global.css';
import './styles/contact.css';
import './styles/footer.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found');

ReactDOM.createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
