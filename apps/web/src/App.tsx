import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ApiKeysPage } from './pages/ApiKeys';
import { CatalogDetailPage } from './pages/CatalogDetail';
import { CatalogPage } from './pages/Catalog';
import { DashboardPage } from './pages/Dashboard';
import { ExecutionsPage } from './pages/Executions';
import { HomePage } from './pages/Home';
import { LoginPage } from './pages/Login';
import { McpsEditPage } from './pages/McpsEdit';
import { McpsNewPage } from './pages/McpsNew';
import { RegisterPage } from './pages/Register';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000 } },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="catalog" element={<CatalogPage />} />
              <Route path="catalog/:slug" element={<CatalogDetailPage />} />
              <Route
                path="dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="mcps/new"
                element={
                  <ProtectedRoute>
                    <McpsNewPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="mcps/:id/edit"
                element={
                  <ProtectedRoute>
                    <McpsEditPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="api-keys"
                element={
                  <ProtectedRoute>
                    <ApiKeysPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="executions"
                element={
                  <ProtectedRoute>
                    <ExecutionsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
