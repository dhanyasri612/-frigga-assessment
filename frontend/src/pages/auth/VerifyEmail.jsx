import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { verifyEmail, resendVerification } from "../../services/authService";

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

  const handleVerify = async (e) => {
    e.preventDefault();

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

      const response = await verifyEmail({
        email: email.trim().toLowerCase(),
        otp,
      });

      if (response.success) {
        toast.success("Email verified successfully!");
        navigate("/login", { replace: true });
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Verification failed. Please try again.",
      );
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

      const response = await resendVerification({
        email: email.trim().toLowerCase(),
      });

      if (response.success) {
        setOtp("");
        toast.success("A new verification code has been sent!");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to resend the verification code.",
      );
    } finally {
      setResending(false);
    }
  };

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

        {/* Verification Card */}
        <div className="bg-white rounded-3xl border border-[#E8EDF5] shadow-[0_12px_45px_rgba(16,27,53,0.06)] p-7 sm:p-9">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="h-16 w-16 rounded-2xl bg-[#EEF3FF] flex items-center justify-center relative">
              <Mail size={29} className="text-[#386BFF]" />
              <div className="absolute -bottom-1 -right-1 bg-[#35D6E8] rounded-full p-1.5 border-4 border-white">
                <CheckCircle2 size={13} className="text-[#101B35]" />
              </div>
            </div>
          </div>

          {/* Heading */}
          <div className="text-center mb-7">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#386BFF] bg-[#EEF3FF] px-3 py-1.5 rounded-full mb-4">
              <ShieldCheck size={14} />
              EMAIL VERIFICATION
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-[#101B35] tracking-tight">
              Verify your email
            </h1>

            <p className="text-sm text-[#64748B] mt-3 leading-6">
              We've sent a 6-digit verification code to your email address.
              Enter the code below to activate your ConnectMinds account.
            </p>
          </div>

          {/* Email */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-[#101B35] mb-2">
              Email address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="w-full px-4 py-3 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] text-[#101B35] text-sm outline-none transition focus:border-[#386BFF] focus:ring-4 focus:ring-[#386BFF]/10"
            />
          </div>

          {/* OTP */}
          <form onSubmit={handleVerify}>
            <label className="block text-sm font-semibold text-[#101B35] mb-3">
              Verification code
            </label>

            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={(e) => handleOtpChange(e.target.value)}
              placeholder="Enter 6-digit code"
              className="w-full px-4 py-4 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] text-[#101B35] text-center text-2xl font-bold tracking-[0.55em] placeholder:text-sm placeholder:font-normal placeholder:tracking-normal outline-none transition focus:border-[#386BFF] focus:ring-4 focus:ring-[#386BFF]/10"
            />

            <p className="text-xs text-[#94A3B8] mt-2">
              Check your inbox and spam folder for the verification email.
            </p>

            {/* Verify Button */}
            <button
              type="submit"
              disabled={loading || otp.length !== 6 || !email.trim()}
              className="w-full mt-6 flex items-center justify-center gap-2 bg-[#386BFF] hover:bg-[#2858E8] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition-all shadow-lg shadow-[#386BFF]/20"
            >
              {loading ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  Verify email
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Resend */}
          <div className="text-center mt-7">
            <p className="text-sm text-[#64748B]">Didn't receive the code?</p>

            <button
              type="button"
              onClick={handleResend}
              disabled={resending || !email.trim()}
              className="inline-flex items-center gap-2 mt-2 text-sm font-semibold text-[#386BFF] hover:text-[#2858E8] disabled:opacity-50 transition"
            >
              <RefreshCw
                size={15}
                className={resending ? "animate-spin" : ""}
              />
              {resending ? "Sending..." : "Resend verification code"}
            </button>
          </div>

          {/* Login Link */}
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

export default VerifyEmail;
