import { Routes, Route, Navigate, BrowserRouter } from "react-router-dom";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import TripCreate from "./pages/TripCreate";
import TripWorkspace from "./pages/TripWorkspace";
import RequireAuth from "./context/RequireAuth";
import { ToasterProvider } from "./components/Toaster";

export default function App() {
  return (
    <ToasterProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<Layout />}>
            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <Dashboard />
                </RequireAuth>
              }
            />
            <Route
              path="/trips/new"
              element={
                <RequireAuth>
                  <TripCreate />
                </RequireAuth>
              }
            />
            <Route
              path="/trips/:id"
              element={
                <RequireAuth>
                  <TripWorkspace />
                </RequireAuth>
              }
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToasterProvider>
  );
}