
import Link from "next/link";
import {
  Package,
  ShieldCheck,
  UserRound,
  ArrowRight,
  Boxes,
  ChartNoAxesCombined,
  LockKeyhole,
  UserPlus,
} from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Package size={25} />
            </div>
            <span className="text-xl font-bold">ProductHub</span>
          </Link>

          <span className="hidden text-sm text-slate-500 sm:block">
            Smart Product Management System
          </span>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-6 pb-12 pt-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
          <Boxes size={34} />
        </div>

        <p className="mt-7 text-sm font-bold uppercase tracking-[0.2em] text-blue-600">
          Welcome to ProductHub
        </p>

        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
          Manage Products.
          <span className="block text-blue-600">
            Manage Business Smarter.
          </span>
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-500">
          A centralized platform to explore products and manage inventory.
          Choose your portal to continue.
        </p>
      </section>

      {/* Login Options */}
      <section className="mx-auto grid max-w-5xl gap-7 px-6 pb-20 md:grid-cols-2">

        {/* User Portal */}
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
            <UserRound size={29} />
          </div>

          <h2 className="mt-7 text-2xl font-bold">
            User Portal
          </h2>

          <p className="mt-3 min-h-14 text-sm leading-6 text-slate-500">
            Access the product catalog, explore available products
            and view product prices.
          </p>

          <div className="my-7 space-y-4">
            <div className="flex items-center gap-3 text-sm text-slate-600">
              <Package size={18} className="text-blue-600" />
              View all available products
            </div>

            <div className="flex items-center gap-3 text-sm text-slate-600">
              <ChartNoAxesCombined size={18} className="text-blue-600" />
              View product information
            </div>

            <div className="flex items-center gap-3 text-sm text-slate-600">
              <LockKeyhole size={18} className="text-blue-600" />
              Secure user authentication
            </div>
          </div>

          <div className="space-y-3">
            <Link
              href="/user/login"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-semibold text-white transition hover:bg-blue-700"
            >
              User Login
              <ArrowRight size={18} />
            </Link>

            <Link
              href="/user/register"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3.5 font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              <UserPlus size={18} />
              Create User Account
            </Link>
          </div>
        </div>

        {/* Admin Portal */}
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white">
            <ShieldCheck size={29} />
          </div>

          <h2 className="mt-7 text-2xl font-bold">
            Admin Portal
          </h2>

          <p className="mt-3 min-h-14 text-sm leading-6 text-slate-500">
            Manage your product inventory, add new products,
            update details and remove products.
          </p>

          <div className="my-7 space-y-4">
            <div className="flex items-center gap-3 text-sm text-slate-600">
              <Package size={18} className="text-blue-600" />
              Add and manage products
            </div>

            <div className="flex items-center gap-3 text-sm text-slate-600">
              <ChartNoAxesCombined size={18} className="text-blue-600" />
              Update inventory details
            </div>

            <div className="flex items-center gap-3 text-sm text-slate-600">
              <LockKeyhole size={18} className="text-blue-600" />
              Secure admin authentication
            </div>
          </div>

          <Link
            href="/admin/login"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3.5 font-semibold text-white transition hover:bg-slate-800"
          >
            Admin Login
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-6 py-6 text-center">
        <p className="text-sm text-slate-500">
          © 2026 ProductHub. All rights reserved.
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Secure Product Management System
        </p>
      </footer>
    </main>
  );
}
