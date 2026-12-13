import { Routes, Route, Navigate } from "react-router-dom";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import VerifyEmail from "../pages/auth/VerifyEmail";
import ForgotPassword from "../pages/auth/ForgotPassword";
import ResetPassword from "../pages/auth/ResetPassword";
import ProtectedRoute from "./ProtectedRoute";
import AppLayout from "../components/layout/AppLayout";
import ProfileSetup from "../pages/onboarding/ProfileSetup";
import Feed from "../pages/feed/Feed";
import Discover from "../pages/discover/Discover";
import CreateWorkspace from "../pages/create/CreateWorkspace";
import CompetitionsHub from "../pages/competitions/CompetitionsHub";
import CreateCompetition from "../pages/competitions/CreateCompetition";
import CompetitionDetail from "../pages/competitions/CompetitionDetail";
import CirclesHub from "../pages/circles/CirclesHub";
import CircleDetail from "../pages/circles/CircleDetail";
import Network from "../pages/network/Network";
import Notifications from "../pages/notifications/Notifications";
import Saved from "../pages/saved/Saved";
import UserProfile from "../pages/profile/UserProfile";
import Settings from "../pages/settings/Settings";

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/onboarding" element={<ProfileSetup />} />
        <Route element={<AppLayout />}>
          <Route path="/feed" element={<Feed />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/create" element={<CreateWorkspace />} />
          <Route path="/competitions" element={<CompetitionsHub />} />
          <Route path="/competitions/create" element={<CreateCompetition />} />
          <Route path="/competitions/:id" element={<CompetitionDetail />} />
          <Route path="/circles" element={<CirclesHub />} />
          <Route path="/circles/:id" element={<CircleDetail />} />
          <Route path="/network" element={<Network />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/profile/:userId" element={<UserProfile />} />
          <Route path="/settings/profile" element={<Settings />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
export default AppRoutes;
