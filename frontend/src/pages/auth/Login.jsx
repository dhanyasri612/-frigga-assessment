import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { loginUser } from "../../services/authService";
import useAuthStore from "../../store/authStore";
import AuthShell from "../../components/auth/AuthShell";
import PasswordInput from "../../components/auth/PasswordInput";
import Button from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/Field";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  const handleLogin = async (event) => {
    event.preventDefault();

    if (!email.trim() || !password) {
      toast.error("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);
      const response = await loginUser({ email: email.trim(), password });

      if (response.success) {
        const { user, accessToken } = response.data;
        setAuth(user, accessToken);
        toast.success(`Welcome back, ${user.name}!`);
        navigate("/feed");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      description="Pick up where you left off — your library, Circles and competitions are waiting."
      footer={
        <>
          New to ConnectMinds?{" "}
          <Link to="/register" className="font-semibold text-brand transition-opacity hover:opacity-80">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleLogin} className="space-y-4">
        <Field label="Email address" htmlFor="email">
          <TextInput
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            size="lg"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>

        <Field
          label="Password"
          htmlFor="password"
          action={
            <Link
              to="/forgot-password"
              className="text-[12px] font-semibold text-brand transition-opacity hover:opacity-80"
            >
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            id="password"
            required
            placeholder="Enter your password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>

        <Button type="submit" variant="primary" fullWidth loading={loading} className="!h-11">
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthShell>
  );
}

export default Login;
