"use client";

import { useEffect, useState } from "react";

export default function SearchBar({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [local, setLocal] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => onChange(local), 300);
    return () => clearTimeout(timer);
  }, [local, onChange]);

  return (
    <input
      type="text"
      placeholder="Search links..."
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      className="px-4 py-2 rounded-lg border text-sm outline-none w-full max-w-md"
      style={{
        background: "var(--bg-secondary)",
        borderColor: "var(--border)",
        color: "var(--text)",
      }}
    />
  );
}
