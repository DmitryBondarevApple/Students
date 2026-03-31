import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Layout from "@/components/Layout";
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import AnimalsPage from "@/pages/AnimalsPage";
import AnimalCardPage from "@/pages/AnimalCardPage";
import NewAnimalPage from "@/pages/NewAnimalPage";
import EventsPage from "@/pages/EventsPage";
import NewEventPage from "@/pages/NewEventPage";
import DiseaseCasesPage from "@/pages/DiseaseCasesPage";
import DiseaseCasePage from "@/pages/DiseaseCasePage";
import NewDiseaseCasePage from "@/pages/NewDiseaseCasePage";
import ReferencesPage from "@/pages/ReferencesPage";
import UsersPage from "@/pages/UsersPage";
import ReportsPage from "@/pages/ReportsPage";
import AnalyticsPage from "@/pages/AnalyticsPage";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
          <span className="text-sm text-muted-foreground">Загрузка...</span>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={
            <ProtectedRoute><Layout /></ProtectedRoute>
          }>
            <Route index element={<DashboardPage />} />
            <Route path="animals" element={<AnimalsPage />} />
            <Route path="animals/new" element={<NewAnimalPage />} />
            <Route path="animals/:id" element={<AnimalCardPage />} />
            <Route path="events" element={<EventsPage />} />
            <Route path="events/new" element={<NewEventPage />} />
            <Route path="disease-cases" element={<DiseaseCasesPage />} />
            <Route path="disease-cases/new" element={<NewDiseaseCasePage />} />
            <Route path="disease-cases/:id" element={<DiseaseCasePage />} />
            <Route path="references" element={<ReferencesPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
