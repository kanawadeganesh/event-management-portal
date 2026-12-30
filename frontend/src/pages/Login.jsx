import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate } from "react-router-dom";
import { CalendarDays, ArrowRight, ShieldCheck, Globe2 } from "lucide-react";
import { useAuth } from "../state";
import { Field } from "../components";
import { errorMessage } from "../api";
export default function Login() {
  const { user, login, loading } = useAuth(),
    [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();
  if (user)
    return (
      <Navigate
        to={user.role === "ADMIN" ? "/admin/dashboard" : "/events"}
        replace
      />
    );
  async function submit(data) {
    setError("");
    try {
      await login(data);
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  return (
    <div className="login-shell">
      <section className="login-story">
        <div className="brand text-white">
          <CalendarDays />
          gather.
        </div>
        <div>
          <p className="eyebrow text-indigo-200 mb-5">
            MAKE ROOM FOR WHAT MATTERS
          </p>
          <h1 className="text-5xl leading-tight text-white max-w-lg">
            Great events
            <br />
            start here.
          </h1>
          <p className="text-indigo-100 mt-6 leading-7 max-w-md">
            A thoughtful workspace to bring your community together. Create,
            schedule, and manage every detail.
          </p>
          <div className="mt-10 space-y-4 text-sm text-indigo-100">
            <p className="flex gap-3">
              <Globe2 size={20} />
              One moment. Every timezone.
            </p>
            <p className="flex gap-3">
              <ShieldCheck size={20} />A secure workspace for your team.
            </p>
          </div>
        </div>
        <p className="text-xs text-indigo-200">
          GATHER / EVENT MANAGEMENT PORTAL
        </p>
      </section>
      <section className="login-form">
        <div className="w-full max-w-sm">
          <p className="eyebrow">WELCOME BACK</p>
          <h1 className="mt-3">Sign in to Gather</h1>
          <p className="muted mt-3 mb-8">Your next great event is waiting.</p>
          <form className="space-y-5" onSubmit={handleSubmit(submit)}>
            <Field label="Username" error={errors.username?.message}>
              <input
                autoComplete="username"
                placeholder="Enter your username"
                {...register("username", { required: "Username is required." })}
              />
            </Field>
            <Field label="Password" error={errors.password?.message}>
              <input
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                {...register("password", { required: "Password is required." })}
              />
            </Field>
            {error && (
              <p role="alert" className="error-banner">
                {error}
              </p>
            )}
            <button
              className="btn primary w-full justify-center py-3"
              disabled={loading || isSubmitting}
            >
              {isSubmitting ? "Signing in…" : "Sign in"}
              <ArrowRight size={17} />
            </button>
          </form>
          <p className="muted text-xs mt-8 leading-5">
            Accounts are provisioned by your administrator. Signing in on a new
            device ends your previous session.
          </p>
          <Link
            className="inline-block mt-5 text-sm font-medium text-indigo-600"
            to="/events"
          >
            Browse public events
          </Link>
        </div>
      </section>
    </div>
  );
}
