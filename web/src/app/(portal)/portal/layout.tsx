import type { Metadata } from "next";
import { PortalAuthGate } from "@/components/portal/PortalAuthGate";
import { PortalChrome } from "@/components/portal/PortalChrome";

export const metadata: Metadata = {
  title: "Portal do Cliente | Greenbush",
};

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <PortalAuthGate />
      <PortalChrome>{children}</PortalChrome>
    </>
  );
}
