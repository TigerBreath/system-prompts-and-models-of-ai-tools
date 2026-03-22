"use client";

import { signIn } from "next-auth/react";

export default function LoginPage() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div
        className="text-center p-10 rounded-2xl border"
        style={{
          background: "var(--bg-secondary)",
          borderColor: "var(--border)",
        }}
      >
        <h1
          className="text-3xl font-bold mb-2"
          style={{ color: "var(--primary)" }}
        >
          Link Organizer
        </h1>
        <p className="mb-8" style={{ color: "var(--text-secondary)" }}>
          Organize links from your emails with tags
        </p>
        <button
          onClick={() => signIn("google", { callbackUrl: "/" })}
          className="px-6 py-3 rounded-lg font-medium text-white transition-colors"
          style={{ background: "var(--primary)" }}
        >
          Sign in with Google
        </button>
        <p
          className="text-xs mt-4"
          style={{ color: "var(--text-secondary)" }}
        >
          We&apos;ll request read-only access to Gmail to sync your links
        </p>
      </div>
    </div>
  );
}
