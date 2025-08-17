import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css'; // You can keep this for global styles if needed

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);