import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import {
  GuestOnly,
  RequireAuth,
  RequireMaster,
  RequireWorkspace,
} from './guards';
import { MarketingLandingPage } from '../pages/MarketingLandingPage';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { WorkspacesPage } from '../pages/WorkspacesPage';
import { WorkspaceCreatePage } from '../pages/WorkspaceCreatePage';
import { WorkspaceDetailPage } from '../pages/WorkspaceDetailPage';
import { TransactionsPage } from '../pages/TransactionsPage';
import { UsersPage } from '../pages/UsersPage';
import { CategoriesPage } from '../pages/CategoriesPage';
import { InvestmentsPage } from '../pages/InvestmentsPage';
import { InvestmentDetailPage } from '../pages/InvestmentDetailPage';
import { EconomiasPage } from '../pages/EconomiasPage';
import { DocumentosPage } from '../pages/DocumentosPage';
import { SegurosPage } from '../pages/SegurosPage';
import { ContasPage } from '../pages/ContasPage';
import { OcultoPage } from '../pages/OcultoPage';
import { SettingsPage } from '../pages/SettingsPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<MarketingLandingPage />} />

      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route element={<RequireWorkspace />}>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="transactions" element={<TransactionsPage />} />
            <Route path="economias" element={<EconomiasPage />} />
            <Route path="documentos" element={<DocumentosPage />} />
            <Route path="seguros" element={<SegurosPage />} />
            <Route path="contas" element={<ContasPage />} />
            <Route path="investments" element={<InvestmentsPage />} />
            <Route path="investments/:id" element={<InvestmentDetailPage />} />
          </Route>

          <Route element={<RequireMaster />}>
            <Route path="oculto" element={<OcultoPage />} />
            <Route path="workspaces" element={<WorkspacesPage />} />
            <Route path="workspaces/create" element={<WorkspaceCreatePage />} />
            <Route path="workspaces/:id" element={<WorkspaceDetailPage />} />
            <Route path="configuracoes" element={<SettingsPage />} />

            <Route element={<RequireWorkspace />}>
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="users" element={<UsersPage />} />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
