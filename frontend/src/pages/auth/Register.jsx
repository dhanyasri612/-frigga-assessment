import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { registerUser } from "../../services/authService";
import AuthShell from "../../components/auth/AuthShell";
import PasswordInput from "../../components/auth/PasswordInput";
import Button from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/Field";

function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (event) => {
    event.preventDefault();

    if (name.trim().length < 2 || name.trim().length > 50) {
      toast.error("Name must contain 2–50 characters.");
      return;
    }

    if (!email.trim()) {
      toast.error("Please enter your email address.");
      return;
    }

    if (
      password.length < 8 ||
      password.length > 72 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password) ||
      new TextEncoder().encode(password).length > 72
    ) {
      toast.error(
        "Password must contain 8–72 characters, uppercase, lowercase, a number and a special character.",
      );
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      const response = await registerUser({ name: name.trim(), email: email.trim(), password });

      if (response.success) {
        toast.success("Account created! Check your email for the OTP.");
        navigate("/verify-email", { state: { email: email.trim().toLowerCase() } });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      description="Publish what you know, join skill Circles and enter competitions."
      width="max-w-[28rem]"
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand transition-opacity hover:opacity-80">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleRegister} className="space-y-4">
        <Field label="Full name" htmlFor="name">
          <TextInput
            id="name"
            type="text"
            required
            autoComplete="name"
            maxLength={50}
            placeholder="Your full name"
            size="lg"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>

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
          hint="8–72 characters with uppercase, lowercase, a number and a special character."
        >
          <PasswordInput
            id="password"
            required
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>

        <Field label="Confirm password" htmlFor="confirm-password">
          <PasswordInput
            id="confirm-password"
            required
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
        </Field>

        <Button type="submit" variant="primary" fullWidth loading={loading} className="!h-11">
          {loading ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}

export default Register;
