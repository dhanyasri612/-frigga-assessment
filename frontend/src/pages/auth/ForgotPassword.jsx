import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail } from "lucide-react";
import toast from "react-hot-toast";

import { forgotPassword } from "../../services/authService";
import AuthShell from "../../components/auth/AuthShell";
import Button from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/Field";

function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      toast.error("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);
      await forgotPassword({ email: normalizedEmail });

      setEmail(normalizedEmail);
      setSubmitted(true);
      toast.success("If an account exists, reset instructions will be sent.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to process your request. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    navigate("/reset-password", { state: { email: email.trim().toLowerCase() } });
  };

  return (
    <AuthShell
      title={submitted ? "Check your email" : "Forgot your password?"}
      description={
        submitted
          ? "If an account exists for this address, reset instructions are on their way."
          : "Enter the email address on your account and we will send reset instructions."
      }
      footer={
        <Link to="/login" className="font-semibold text-brand transition-opacity hover:opacity-80">
          Back to sign in
        </Link>
      }
    >
      {!submitted ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Email address" htmlFor="forgot-email">
            <TextInput
              id="forgot-email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              size="lg"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={loading}
            disabled={!email.trim()}
            className="!h-11"
          >
            {loading ? "Sending…" : "Send reset instructions"}
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="rounded-md bg-surface-muted p-4 text-center">
            <Mail size={20} className="mx-auto text-ink-muted" aria-hidden="true" />
            <p className="mt-2 break-all text-[13.5px] font-semibold text-ink">{email}</p>
            <p className="mt-0.5 text-[12px] text-ink-muted">
              Check your inbox and spam folder.
            </p>
          </div>

          <Button variant="primary" fullWidth onClick={handleContinue} className="!h-11">
            Continue to reset password
          </Button>

          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="w-full text-[12.5px] font-semibold text-brand transition-opacity hover:opacity-80"
          >
            Try another email address
          </button>
        </div>
      )}
    </AuthShell>
  );
}

export default ForgotPassword;
