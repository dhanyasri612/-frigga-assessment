import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

import { verifyEmail, resendVerification } from "../../services/authService";
import AuthShell from "../../components/auth/AuthShell";
import Button from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/Field";

function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || "");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleOtpChange = (value) => {
    setOtp(value.replace(/\D/g, "").slice(0, 6));
  };

  const handleVerify = async (event) => {
    event.preventDefault();

    if (!email.trim()) {
      toast.error("Please enter your email address.");
      return;
    }

    if (otp.length !== 6) {
      toast.error("Please enter the complete 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);
      const response = await verifyEmail({ email: email.trim().toLowerCase(), otp });

      if (response.success) {
        toast.success("Email verified successfully!");
        navigate("/login", { replace: true });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      toast.error("Please enter your email address.");
      return;
    }

    try {
      setResending(true);
      const response = await resendVerification({ email: email.trim().toLowerCase() });

      if (response.success) {
        setOtp("");
        toast.success("A new verification code has been sent!");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to resend the verification code.");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      title="Verify your email"
      description="We sent a six-digit code to your email. Enter it below to activate your account."
      footer={
        <Link to="/login" className="font-semibold text-brand transition-opacity hover:opacity-80">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleVerify} className="space-y-4">
        <Field label="Email address" htmlFor="verify-email">
          <TextInput
            id="verify-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            size="lg"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>

        <Field
          label="Verification code"
          htmlFor="otp"
          hint="Check your inbox and spam folder. The code expires shortly."
        >
          <input
            id="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            onChange={(event) => handleOtpChange(event.target.value)}
            placeholder="000000"
            className="h-12 w-full rounded-md border border-line bg-surface-muted px-3 text-center text-[20px] font-bold tracking-[0.4em] text-ink outline-none transition-[border-color,background-color,box-shadow] placeholder:text-[14px] placeholder:font-normal placeholder:tracking-normal placeholder:text-ink-faint focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/15"
          />
        </Field>

        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={loading}
          disabled={otp.length !== 6 || !email.trim()}
          className="!h-11"
        >
          {loading ? "Verifying…" : "Verify email"}
        </Button>
      </form>

      <div className="mt-4 border-t border-line pt-4 text-center">
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || !email.trim()}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand transition-opacity hover:opacity-80 disabled:opacity-50"
        >
          <RefreshCw size={13} className={resending ? "animate-spin" : ""} aria-hidden="true" />
          {resending ? "Sending…" : "Resend verification code"}
        </button>
      </div>
    </AuthShell>
  );
}

export default VerifyEmail;
