import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { ToasterProvider } from "./components/Toaster";
import RequireAuth from "./context/RequireAuth";
import Account from "./pages/Account";
import CheckInAnswer from "./pages/CheckInAnswer";
import Dashboard from "./pages/Dashboard";
import ForgotPassword from "./pages/ForgotPassword";
import Help from "./pages/Help";
import Invite from "./pages/Invite";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import PhotoCredits from "./pages/PhotoCredits";
import Privacy from "./pages/Privacy";
import ResetPassword from "./pages/ResetPassword";
import SharedTrip from "./pages/SharedTrip";
import Signup from "./pages/Signup";
import TripCreate from "./pages/TripCreate";
import TripWorkspace from "./pages/TripWorkspace";

export default function App() {
  return (
    <ToasterProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/photo-credits" element={<PhotoCredits />} />
            <Route path="/help" element={<Help />} />
            <Route path="/shared/:token" element={<SharedTrip />} />
            <Route path="/check-in/:token" element={<CheckInAnswer />} />
            <Route element={<RequireAuth />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/account" element={<Account />} />
              <Route path="/trips/new" element={<TripCreate />} />
              <Route path="/trips/:id" element={<TripWorkspace />} />
              <Route path="/invite/:token" element={<Invite />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToasterProvider>
  );
}
