import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css'; 
// 1. 引入防盗门组件
import AuthGuard from './components/AuthGuard';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    {/* 2. 用 AuthGuard 把 App 包起来 */}
    {/* 这样必须先通过验证，才能看到 App */}
    <AuthGuard>
      <App />
    </AuthGuard>
  </React.StrictMode>
);