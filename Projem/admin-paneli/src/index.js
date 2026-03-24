// src/index.js (GÜNCELLENDİ)

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ModalProvider } from './ModalContext'; // <-- YENİ İMPORT
import './index.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    {/*###################################################*/}
    {/*##### YENİ EKLENDİ: ModalProvider #####*/}
    {/*###################################################*/}
    <ModalProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ModalProvider>
    {/*###################################################*/}
  </React.StrictMode>
);