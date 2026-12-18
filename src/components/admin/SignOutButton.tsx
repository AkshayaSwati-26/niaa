"use client";

export default function SignOutButton() {
  return <button onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); location.assign("/admin/login"); }} className="rounded-full border border-[#4A1230]/20 px-4 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C2457A]">Sign out</button>;
}
