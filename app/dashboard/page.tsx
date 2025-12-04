"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function DashboardPage() {
  const router = useRouter();
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkSession() {
      try {
        const response = await fetch("/api/auth/session");
        if (response.ok) {
          const data = await response.json();
          setSession(data.session);
        }
      } catch (err) {
        console.error("Failed to check session:", err);
      } finally {
        setLoading(false);
      }
    }

    checkSession();
  }, []);

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
      router.push("/login");
    } catch (err) {
      console.error("Sign out failed:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700">
        <div className="text-white text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-white mb-4" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 p-8">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-2xl p-8">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-bold text-slate-900">Welcome to Dashboard</h1>
            <button
              onClick={handleSignOut}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium"
            >
              Sign Out
            </button>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
            <p className="text-green-800 font-semibold">✓ Login Successful!</p>
            <p className="text-green-700 mt-2">The redirect system is working correctly.</p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-800">Session Information</h2>
            {session ? (
              <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                <p className="text-slate-700">
                  <span className="font-semibold">Role:</span> {session.role}
                </p>
                <p className="text-slate-700">
                  <span className="font-semibold">Username:</span> {session.username}
                </p>
              </div>
            ) : (
              <p className="text-slate-600">No session found</p>
            )}
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200">
            <button
              onClick={() => router.push("/courses")}
              className="w-full px-6 py-3 bg-slate-700 text-white rounded-lg hover:bg-slate-800 transition font-semibold"
            >
              Go to Courses
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
