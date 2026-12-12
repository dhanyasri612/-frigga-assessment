import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Mail,
} from "lucide-react";
import toast from "react-hot-toast";
import { resetPassword } from "../../services/authService";

function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.email || "");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const validatePassword = (password) => {
    const validLength = password.length >= 8 && password.length <= 72;
    const validLowercase = /[a-z]/.test(password);
    const validUppercase = /[A-Z]/.test(password);
    const validNumber = /\d/.test(password);
    const validSpecial = /[^A-Za-z0-9]/.test(password);
    const validBytes = new TextEncoder().encode(password).length <= 72;

    return (
      validLength &&
      validLowercase &&
      validUppercase &&
      validNumber &&
      validSpecial &&
      validBytes
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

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
        error.response?.data?.message ||
          "Invalid or expired OTP. Please request a new one.",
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
    {
      label: "One special character",
      valid: /[^A-Za-z0-9]/.test(newPassword),
    },
    {
      label: "Maximum 72 UTF-8 bytes",
      valid: new TextEncoder().encode(newPassword).length <= 72,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center justify-center">
            <img
              src="/ConnectMinds-logo.svg"
              alt="ConnectMinds"
              className="h-12 w-auto object-contain"
            />
          </Link>

          <p className="text-sm text-[#64748B] mt-3">
            Connect. Share. Inspire. Grow.
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl border border-[#E8EDF5] shadow-[0_12px_45px_rgba(16,27,53,0.06)] p-7 sm:p-9">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="h-16 w-16 rounded-2xl bg-[#EEF3FF] flex items-center justify-center">
              <LockKeyhole size={30} className="text-[#386BFF]" />
            </div>
          </div>

          {/* Heading */}
          <div className="text-center mb-7">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#386BFF] bg-[#EEF3FF] px-3 py-1.5 rounded-full mb-4">
              <ShieldCheck size={14} />
              SECURE ACCOUNT RECOVERY
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-[#101B35] tracking-tight">
              Create new password
            </h1>

            <p className="text-sm text-[#64748B] mt-3 leading-6">
              Verify your email with the OTP we sent and choose a new password.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-[#101B35] mb-2">
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]"
                />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  autoComplete="email"
                  required
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] text-[#101B35] text-sm outline-none transition focus:border-[#386BFF] focus:ring-4 focus:ring-[#386BFF]/10"
                />
              </div>
            </div>

            {/* OTP */}
            <div>
              <label className="block text-sm font-semibold text-[#101B35] mb-2">
                Six-digit email OTP
              </label>

              <input
                type="text"
                inputMode="numeric"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Enter your 6-digit OTP"
                autoComplete="one-time-code"
                maxLength={6}
                required
                className="w-full px-4 py-3.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] text-[#101B35] text-center text-lg tracking-[0.5em] font-semibold outline-none transition focus:border-[#386BFF] focus:ring-4 focus:ring-[#386BFF]/10"
              />

              <p className="text-xs text-[#94A3B8] mt-2">
                Enter the OTP from your ConnectMinds password-reset email. It
                expires in 10 minutes.
              </p>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-sm font-semibold text-[#101B35] mb-2">
                New password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Create a strong password"
                  autoComplete="new-password"
                  required
                  className="w-full px-4 pr-12 py-3.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] text-[#101B35] text-sm outline-none transition focus:border-[#386BFF] focus:ring-4 focus:ring-[#386BFF]/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#386BFF]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Password Rules */}
            {newPassword.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {passwordRules.map((rule) => (
                  <div
                    key={rule.label}
                    className={`flex items-center gap-1.5 text-xs ${
                      rule.valid ? "text-green-600" : "text-[#94A3B8]"
                    }`}
                  >
                    <ShieldCheck size={13} />
                    {rule.label}
                  </div>
                ))}
              </div>
            )}

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-semibold text-[#101B35] mb-2">
                Confirm new password
              </label>

              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  required
                  className="w-full px-4 pr-12 py-3.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] text-[#101B35] text-sm outline-none transition focus:border-[#386BFF] focus:ring-4 focus:ring-[#386BFF]/10"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#386BFF]"
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>

              {confirmPassword.length > 0 && (
                <p
                  className={`text-xs mt-2 ${
                    confirmPassword === newPassword
                      ? "text-green-600"
                      : "text-red-500"
                  }`}
                >
                  {confirmPassword === newPassword
                    ? "Passwords match"
                    : "Passwords do not match"}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={
                loading ||
                !email.trim() ||
                !/^\d{6}$/.test(otp) ||
                !validatePassword(newPassword) ||
                newPassword !== confirmPassword
              }
              className="w-full flex items-center justify-center gap-2 bg-[#386BFF] hover:bg-[#2858E8] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition-all shadow-lg shadow-[#386BFF]/20"
            >
              {loading ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  Resetting password...
                </>
              ) : (
                <>
                  Reset password
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Back to login */}
          <div className="border-t border-[#EEF1F6] mt-7 pt-6 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm text-[#64748B] hover:text-[#386BFF] transition"
            >
              <ArrowLeft size={15} />
              Back to sign in
            </Link>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-[#94A3B8] mt-7">
          © {new Date().getFullYear()} ConnectMinds. All rights reserved.
        </p>
      </div>
    </div>
  );
}

export default ResetPassword;
