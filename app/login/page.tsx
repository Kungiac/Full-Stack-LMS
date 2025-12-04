"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";

const STUDENT_MODE = "student";
const ADMIN_MODE = "admin";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const [loginMode, setLoginMode] = useState<"teacher" | "student">("teacher");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      let data;
      const contentType = response.headers.get("content-type");
      if (contentType?.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        console.error("Non-JSON response:", text);
        setError(`Server error: Unexpected response format`);
        setIsLoading(false);
        return;
      }

      if (!response.ok) {
        setError(data.error || "Login failed. Please try again.");
        setIsLoading(false);
        return;
      }

      console.log("Login successful, response data:", data);

      // Check if there was an original redirectTo param, otherwise determine based on login mode
      const originalRedirect = searchParams.get("redirectTo");
      let destination = originalRedirect || data.redirectTo;
      
      // If no explicit redirect, route based on login mode
      if (!destination) {
        if (loginMode === "student") {
          // For students, redirect to their profile page
          // The email is in the format student.one@student.university.edu
          // Extract username part before @
          const username = email.split('@')[0];
          destination = `/students/${username}`;
        } else {
          destination = "/courses";
        }
      }

      console.log("Original redirect param:", originalRedirect);
      console.log("Auth endpoint redirectTo:", data.redirectTo);
      console.log("Login mode:", loginMode);
      console.log("Final destination:", destination);
      
      setNavigating(true);
      
      // Use window.location for a hard refresh to ensure page loads
      setTimeout(() => {
        window.location.href = destination;
      }, 100);
    } catch (err) {
      console.error("Login failed:", err);
      setError(
        err instanceof Error && err.message.includes("JSON")
          ? "Server returned invalid response. Please check the server logs."
          : "Unable to login right now. Please try again."
      );
    } finally {
      if (!navigating) {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700">
      <div className="bg-white p-10 rounded-lg shadow-2xl w-full max-w-sm">
        <div className="mb-8">
          <div className="w-12 h-12 bg-gradient-to-br from-slate-700 to-slate-900 rounded-lg mb-4" />
        </div>
        <h2 className="text-2xl font-semibold mb-2 text-slate-800 text-center">
          Welcome Back
        </h2>
        <p className="text-slate-600 text-center mb-6">
          Sign in to your account
        </p>
        
        {/* Login Mode Toggle */}
        <div className="flex gap-2 mb-6">
          <button
            type="button"
            onClick={() => setLoginMode("teacher")}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
              loginMode === "teacher"
                ? "bg-slate-700 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Teacher
          </button>
          <button
            type="button"
            onClick={() => setLoginMode("student")}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
              loginMode === "student"
                ? "bg-slate-700 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Student
          </button>
        </div>
        
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div>
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border-2 border-slate-300 rounded-lg p-3 w-full bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-700 focus:border-slate-700 transition placeholder:text-slate-400"
              required
            />
          </div>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="border-2 border-slate-300 rounded-lg p-3 w-full bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-700 focus:border-slate-700 transition placeholder:text-slate-400"
              required
            />
            <button
              type="button"
              onMouseDown={() => setShowPassword(true)}
              onMouseUp={() => setShowPassword(false)}
              onMouseLeave={() => setShowPassword(false)}
              onTouchStart={() => setShowPassword(true)}
              onTouchEnd={() => setShowPassword(false)}
              className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 transition"
              title="Hold to reveal password"
            >
              {showPassword ? (
                <svg
                  className="w-5 h-5"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
                </svg>
              ) : (
                <svg
                  className="w-5 h-5"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.63-2.92 3.12-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46A11.804 11.804 0 001 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm5.31-7.78L13 3.27l4.15 4.15 2.83-2.83c.78-.67 1.93-.67 2.71 0 .78.78.78 1.93 0 2.71L20.69 10.13l2.83 2.83c.78.78.78 1.93 0 2.71-.78.78-1.93.78-2.71 0L18 12.84" />
                </svg>
              )}
            </button>
          </div>
          {error && (
            <p className="text-sm text-red-600 text-center" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-lg p-3 w-full bg-slate-700 text-white font-semibold hover:bg-slate-800 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
