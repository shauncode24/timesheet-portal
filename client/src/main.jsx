import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import QueryProvider from './context/QueryProvider.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { RouterProvider } from 'react-router';
import { router } from './routes/AppRoutes.jsx';
import './styles/theme.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <ToastProvider>
        <QueryProvider>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </QueryProvider>
      </ToastProvider>
    </ErrorBoundary>
  </StrictMode>,
);
