import { useState } from "react";
import { Eye, EyeOff, ArrowRight, Mail, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { loginUser } from "../../services/authService";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import useAuthStore from "../../store/authStore";

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      toast.error("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await loginUser({
        email: email.trim(),
        password,
      });

      if (response.success) {
        const { user, accessToken } = response.data;

        setAuth(user, accessToken);

        toast.success(`Welcome back, ${user.name}!`);

        navigate("/feed");
      }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        "Login failed. Please check your credentials.";

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen grid lg:grid-cols-2 bg-white">
      {/* Branding section */}
      <section className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-[#101B35] p-12 xl:p-16 text-white">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-[#386BFF]/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-[#35D6E8]/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#363737] bg-white p-1.5">
            <img
              src="../public/ConnectMinds-logo.svg"
              alt="ConnectMinds"
              className="h-full w-full object-contain"
            />
          </div>

          <span className="text-2xl font-bold tracking-tight text-white">
            ConnectMinds
          </span>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-blue-100">
            <span className="h-2 w-2 rounded-full bg-[#35D6E8]" />A community
            built around growth
          </div>

          <h1 className="text-5xl xl:text-6xl font-bold leading-[1.12] tracking-tight">
            Great minds
            <br />
            <span className="text-[#35D6E8]">grow together.</span>
          </h1>

          <p className="mt-7 max-w-md text-lg leading-8 text-slate-300">
            Discover people who share your interests, exchange knowledge, and
            turn your learning goals into meaningful connections.
          </p>

          <div className="mt-10 flex items-center gap-4">
            <div className="flex -space-x-3">
              {["D", "A", "S", "K"].map((letter, index) => (
                <div
                  key={letter}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#101B35] text-sm font-semibold ${
                    index % 2 === 0 ? "bg-blue-500" : "bg-cyan-600"
                  }`}
                >
                  {letter}
                </div>
              ))}
            </div>
            <p className="text-sm text-slate-300">
              Learn together. Achieve together.
            </p>
          </div>
        </div>

        <p className="relative z-10 text-sm text-slate-400">
          Connect. Share. Inspire. Grow.
        </p>
      </section>

      {/* Login section */}
      <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <div className="mb-12 flex items-center gap-3 lg:hidden">
            <img
              src="../public/ConnectMinds-logo.svg"
              alt="ConnectMinds logo"
              className="h-11 w-11 object-contain"
            />
            <span className="text-xl font-bold text-[#101B35]">
              ConnectMinds
            </span>
          </div>

          <div className="mb-9">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#386BFF]">
              Welcome back
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-[#101B35] sm:text-4xl">
              Sign in to your account
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Continue your journey of connecting and growing with others.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-[#101B35]"
              >
                Email address
              </label>
              <div className="flex items-center rounded-xl border border-[#E7EBF3] bg-white px-4 transition focus-within:border-[#386BFF] focus-within:ring-4 focus-within:ring-blue-500/10">
                <Mail size={19} className="text-slate-400" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-13 w-full bg-transparent px-3 text-sm outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-sm font-semibold text-[#101B35]"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm font-semibold text-[#386BFF] hover:text-blue-700"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="flex items-center rounded-xl border border-[#E7EBF3] bg-white px-4 transition focus-within:border-[#386BFF] focus-within:ring-4 focus-within:ring-blue-500/10">
                <Lock size={19} className="text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-13 w-full bg-transparent px-3 text-sm outline-none placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-[#101B35]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#386BFF] px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-500">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="font-semibold text-[#386BFF] hover:text-blue-700"
            >
              Create an account
            </Link>
          </p>

          <p className="mt-12 text-center text-xs text-slate-400">
            © 2026 ConnectMinds. All rights reserved.
          </p>
        </div>
      </section>
    </main>
  );
}

export default Login;
