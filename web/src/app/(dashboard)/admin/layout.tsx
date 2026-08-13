import { AdminSectionGate } from "@/components/auth/AdminSectionGate";
import { MustChangePasswordGate } from "@/components/auth/MustChangePasswordGate";
import { Navbar } from "@/components/navbar/Navbar";
import { AdminSidebarClient } from "@/components/sidebar/nav/AdminSidebarClient";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden">
      <MustChangePasswordGate />
      <AdminSectionGate />
      <AdminSidebarClient />
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-white">
          {children}
        </main>
      </div>
    </div>
  );
}
