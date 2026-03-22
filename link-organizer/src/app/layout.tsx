import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { auth } from "@/lib/auth";
import { SessionProvider } from "@/components/SessionProvider";

export const metadata: Metadata = {
  title: "Link Organizer",
  description: "Organize and tag links from your email",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <html lang="en">
      <body className="bg-white text-gray-900 antialiased">
        <SessionProvider session={session}>
          {session?.user ? (
            <div className="flex h-screen">
              <Sidebar />
              <main className="flex-1 overflow-y-auto p-6">{children}</main>
            </div>
          ) : (
            <main>{children}</main>
          )}
        </SessionProvider>
      </body>
    </html>
  );
}
