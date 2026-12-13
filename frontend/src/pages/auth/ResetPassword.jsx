import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Check, Minus } from "lucide-react";
import toast from "react-hot-toast";

import { resetPassword } from "../../services/authService";
import AuthShell from "../../components/auth/AuthShell";
import PasswordInput from "../../components/auth/PasswordInput";
import Button from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/Field";

function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.email || "");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const validatePassword = (password) => {
    const validLength = password.length >= 8 && password.length <= 72;
    const validLowercase = /[a-z]/.test(password);
    const validUppercase = /[A-Z]/.test(password);
    const validNumber = /\d/.test(password);
    const validSpecial = /[^A-Za-z0-9]/.test(password);
    const validBytes = new TextEncoder().encode(password).length <= 72;

    return (
      validLength && validLowercase && validUppercase && validNumber && validSpecial && validBytes
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      toast.error("Please enter your email address.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      toast.error("Please enter a valid six-digit OTP.");
      return;
    }

    if (!validatePassword(newPassword)) {
      toast.error("Password must meet all security requirements.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      const response = await resetPassword({
        email: normalizedEmail,
        otp: otp.trim(),
        newPassword,
      });

      if (response.success) {
        toast.success("Password reset successfully!");
        navigate("/login", { replace: true });
      } else {
        toast.error(response.message || "Unable to reset password.");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Invalid or expired OTP. Please request a new one.",
      );
    } finally {
      setLoading(false);
    }
  };

  const passwordRules = [
    { label: "At least 8 characters", valid: newPassword.length >= 8 },
    { label: "One uppercase letter", valid: /[A-Z]/.test(newPassword) },
    { label: "One lowercase letter", valid: /[a-z]/.test(newPassword) },
    { label: "One number", valid: /\d/.test(newPassword) },
    { label: "One special character", valid: /[^A-Za-z0-9]/.test(newPassword) },
    {
      label: "Maximum 72 bytes",
      valid: new TextEncoder().encode(newPassword).length <= 72,
    },
  ];

  return (
    <AuthShell
      title="Create a new password"
      description="Confirm the six-digit code we emailed you, then choose a new password."
      width="max-w-[28rem]"
      footer={
        <Link to="/login" className="font-semibold text-brand transition-opacity hover:opacity-80">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email address" htmlFor="reset-email">
          <TextInput
            id="reset-email"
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
          label="Six-digit code"
          htmlFor="reset-otp"
          hint="From the password-reset email. It expires in 10 minutes."
        >
          <input
            id="reset-otp"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            autoComplete="one-time-code"
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            className="h-11 w-full rounded-md border border-line bg-surface-muted px-3 text-center font-mono text-[17px] font-semibold tracking-[0.4em] text-ink outline-none transition-[border-color,background-color,box-shadow] placeholder:tracking-normal placeholder:text-ink-faint focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/15"
          />
        </Field>

        <Field label="New password" htmlFor="new-password">
          <PasswordInput
            id="new-password"
            required
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
        </Field>

        {newPassword.length > 0 && (
          <div className="grid grid-cols-1 gap-1.5 rounded-md bg-surface-muted p-3 sm:grid-cols-2">
            {passwordRules.map((rule) => (
              <p
                key={rule.label}
                className={`flex items-center gap-1.5 text-[11.5px] ${
                  rule.valid ? "font-medium text-positive" : "text-ink-muted"
                }`}
              >
                {rule.valid ? (
                  <Check size={12} aria-hidden="true" />
                ) : (
                  <Minus size={12} aria-hidden="true" />
                )}
                {rule.label}
              </p>
            ))}
          </div>
        )}

        <Field label="Confirm new password" htmlFor="confirm-new-password">
          <PasswordInput
            id="confirm-new-password"
            required
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
        </Field>

        {confirmPassword.length > 0 && (
          <p
            className={`text-[12px] font-medium ${
              confirmPassword === newPassword ? "text-positive" : "text-danger"
            }`}
          >
            {confirmPassword === newPassword ? "Passwords match" : "Passwords do not match"}
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={loading}
          disabled={
            !email.trim() ||
            !/^\d{6}$/.test(otp) ||
            !validatePassword(newPassword) ||
            newPassword !== confirmPassword
          }
          className="!h-11"
        >
          {loading ? "Resetting…" : "Reset password"}
        </Button>
      </form>
    </AuthShell>
  );
}

export default ResetPassword;
