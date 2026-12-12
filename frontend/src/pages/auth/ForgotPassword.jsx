import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import toast from "react-hot-toast";
import { forgotPassword } from "../../services/authService";

function ForgotPassword() {
  console.log("UPDATED FORGOT PASSWORD COMPONENT LOADED");
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      toast.error("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);

      await forgotPassword({
        email: normalizedEmail,
      });

      // Show confirmation after any successful HTTP response.
      setEmail(normalizedEmail);
      setSubmitted(true);

      toast.success("If an account exists, reset instructions will be sent.");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to process your request. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    console.log("Continue button clicked");
    console.log("Email:", email);
    navigate("/reset-password", {
      state: {
        email: email.trim().toLowerCase(),
      },
    });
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

        {/* Card */}
        <div className="bg-white rounded-3xl border border-[#E8EDF5] shadow-[0_12px_45px_rgba(16,27,53,0.06)] p-7 sm:p-9">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="h-16 w-16 rounded-2xl bg-[#EEF3FF] flex items-center justify-center">
              {submitted ? (
                <CheckCircle2 size={30} className="text-[#386BFF]" />
              ) : (
                <ShieldCheck size={30} className="text-[#386BFF]" />
              )}
            </div>
          </div>

          {/* Heading */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#386BFF] bg-[#EEF3FF] px-3 py-1.5 rounded-full mb-4">
              <ShieldCheck size={14} />
              ACCOUNT RECOVERY
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-[#101B35] tracking-tight">
              {submitted ? "Check your email" : "Forgot your password?"}
            </h1>

            <p className="text-sm text-[#64748B] mt-3 leading-6">
              {submitted
                ? "If an account exists for this email address, password reset instructions will be sent to your inbox."
                : "No worries! Enter the email address associated with your account and we'll help you reset your password."}
            </p>
          </div>

          {!submitted ? (
            <form onSubmit={handleSubmit}>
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
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] text-[#101B35] text-sm outline-none transition focus:border-[#386BFF] focus:ring-4 focus:ring-[#386BFF]/10"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !email.trim()}
                className="w-full mt-6 flex items-center justify-center gap-2 bg-[#386BFF] hover:bg-[#2858E8] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition-all shadow-lg shadow-[#386BFF]/20"
              >
                {loading ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    Send reset instructions
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Email confirmation */}
              <div className="rounded-xl bg-[#F7F9FC] border border-[#E8EDF5] p-4 text-center">
                <Mail size={22} className="text-[#386BFF] mx-auto mb-2" />

                <p className="text-sm font-semibold text-[#101B35] break-all">
                  {email}
                </p>

                <p className="text-xs text-[#64748B] mt-1">
                  Check your inbox and spam folder.
                </p>
              </div>

              {/* Continue to Reset Password */}
              <button
                type="button"
                onClick={handleContinue}
                className="w-full flex items-center justify-center gap-2 bg-[#386BFF] hover:bg-[#2858E8] text-white font-semibold py-3.5 rounded-xl transition-all shadow-lg shadow-[#386BFF]/20"
              >
                Continue to Reset Password
                <ArrowRight size={18} />
              </button>

              {/* Try another email */}
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="w-full text-sm font-semibold text-[#386BFF] hover:text-[#2858E8] py-2"
              >
                Try another email address
              </button>
            </div>
          )}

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

export default ForgotPassword;
