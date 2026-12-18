
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  Package,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  UserRound,
  UserPlus,
  ShoppingBag,
  Sparkles,
  Truck,
  Headphones,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000/api";

type Role = "user" | "admin";

export default function RoleLogin({ role }: { role: Role }) {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isAdmin = role === "admin";

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/${role}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || "Invalid email or password.");
      }

      if (!data?.token) {
        throw new Error("Authentication token not received.");
      }

      const userResponse = await fetch(`${API_URL}/user`, {
        headers: {
          Authorization: `Bearer ${data.token}`,
          Accept: "application/json",
        },
        cache: "no-store",
      });

      const userData = await userResponse.json().catch(() => null);

      if (!userResponse.ok || !userData?.user) {
        throw new Error("Unable to verify your account.");
      }

      const user = userData.user;

      if (user.role !== role) {
        await fetch(`${API_URL}/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${data.token}`,
            Accept: "application/json",
          },
        }).catch(() => undefined);

        throw new Error(
          isAdmin
            ? "This account is not registered as an administrator. Please use User Login."
            : "This account is an administrator. Please use Admin Login."
        );
      }

      sessionStorage.setItem("auth_token", data.token);
      sessionStorage.setItem("auth_user", JSON.stringify(user));

      router.replace(isAdmin ? "/admin" : "/user");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f3ef] p-3 sm:p-6 lg:p-10">
      <div className="mx-auto grid min-h-[calc(100vh-24px)] max-w-7xl overflow-hidden rounded-3xl bg-white shadow-2xl shadow-slate-300/40 lg:min-h-[calc(100vh-80px)] lg:grid-cols-[1.1fr_0.9fr]">

        {/* LEFT: SHOPPING SHOWCASE */}
        <section className="relative flex flex-col justify-between overflow-hidden bg-[#172b24] p-7 text-white sm:p-10 lg:p-12">

          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-400/10 blur-3xl" />
          <div className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-yellow-400/10 blur-3xl" />

          {/* BRAND */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="rounded-2xl bg-white p-3 text-[#172b24]">
              <Package size={27} />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                ProductHub
              </h1>
              <p className="text-xs tracking-widest text-emerald-200">
                SMART PRODUCT MANAGEMENT
              </p>
            </div>
          </div>

          {/* HERO CONTENT */}
          <div className="relative z-10 my-10">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-emerald-100 backdrop-blur">
              <Sparkles size={15} />
              Your shopping experience starts here
            </div>

            <h2 className="max-w-xl text-4xl font-bold leading-tight sm:text-5xl">
              {isAdmin
                ? "Manage everything. Grow your business."
                : "Discover products. Shop with confidence."}
            </h2>

            <p className="mt-5 max-w-md text-base leading-7 text-emerald-100/70">
              {isAdmin
                ? "Your complete workspace to manage products, monitor inventory and keep your business organized."
                : "Explore quality products, discover great choices and manage your orders in one convenient place."}
            </p>
          </div>

          {/* PRODUCT IMAGE SHOWCASE */}
          <div className="relative z-10 grid grid-cols-2 gap-4 sm:gap-5">

            <div className="group relative overflow-hidden rounded-2xl bg-white/10">
              <img
                src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700"
                alt="Premium headphones"
                className="h-48 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-60"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
              <p className="absolute bottom-4 left-4 font-semibold">
                Electronics
              </p>
            </div>

            <div className="group relative mt-8 overflow-hidden rounded-2xl bg-white/10">
              <img
                src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700"
                alt="Premium wristwatch"
                className="h-48 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-60"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
              <p className="absolute bottom-4 left-4 font-semibold">
                Accessories
              </p>
            </div>

          </div>

          {/* FEATURES */}
          <div className="relative z-10 mt-10 grid grid-cols-3 gap-3 border-t border-white/15 pt-7">

            <div>
              <ShoppingBag size={21} className="mb-2 text-emerald-300" />
              <p className="text-xs font-semibold sm:text-sm">Easy Shopping</p>
            </div>

            <div>
              <Truck size={21} className="mb-2 text-emerald-300" />
              <p className="text-xs font-semibold sm:text-sm">Order Tracking</p>
            </div>

            <div>
              <Headphones size={21} className="mb-2 text-emerald-300" />
              <p className="text-xs font-semibold sm:text-sm">Easy Management</p>
            </div>

          </div>

          <p className="relative z-10 mt-8 text-xs text-emerald-100/50">
            © 2026 ProductHub. All rights reserved.
          </p>
        </section>

        {/* RIGHT: LOGIN FORM */}
        <section className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">

          {/* MOBILE BRAND */}
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="rounded-xl bg-[#172b24] p-3 text-white">
              <Package size={23} />
            </div>

            <span className="text-xl font-bold text-slate-900">
              ProductHub
            </span>
          </div>

          {/* LOGIN HEADING */}
          <div className="mb-9">

            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">
              {isAdmin ? (
                <ShieldCheck size={17} />
              ) : (
                <UserRound size={17} />
              )}

              {isAdmin ? "ADMIN PORTAL" : "CUSTOMER PORTAL"}
            </div>

            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {isAdmin ? "Welcome back!" : "Welcome back!"}
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              {isAdmin
                ? "Sign in to access your product management dashboard."
                : "Sign in to continue exploring and shopping with ProductHub."}
            </p>
          </div>

          {/* LOGIN FORM */}
          <form onSubmit={handleLogin} className="space-y-6">

            {/* EMAIL */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:ring-4 focus:ring-emerald-700/10"
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Password
              </label>

              <div className="relative">
                <Lock
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:ring-4 focus:ring-emerald-700/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-800"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* ERROR */}
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
              >
                {error}
              </div>
            )}

            {/* SIGN IN */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#172b24] py-4 font-semibold text-white shadow-lg shadow-emerald-950/10 transition hover:bg-[#254638] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in to ProductHub"}

              {!loading && <ArrowRight size={19} />}
            </button>

          </form>

          {/* REGISTER */}
          {!isAdmin && (
            <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center">

              <div className="flex items-center justify-center gap-2 text-sm text-slate-600">
                <UserPlus size={18} className="text-emerald-800" />
                Don't have an account?
              </div>

              <Link
                href="/user/register"
                className="mt-3 inline-flex items-center gap-2 font-semibold text-emerald-800 transition hover:text-emerald-600"
              >
                Create New Account
                <ArrowRight size={17} />
              </Link>

            </div>
          )}

          {/* BACK LINK */}
          <div className="mt-9 text-center">
            <Link
              href="/"
              className="text-sm font-medium text-slate-500 transition hover:text-emerald-800"
            >
              ← Back to ProductHub
            </Link>
          </div>

          <p className="mt-8 text-center text-xs text-slate-400">
            Secure Product Management System
          </p>

        </section>
      </div>
    </main>
  );
}
