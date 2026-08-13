"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { getMyProfile } from "@/lib/portal-api";

const PUBLIC_PORTAL_PATHS = ["/portal/login"];

export function PortalAuthGate() {
  const router = useRouter();
  const pathname = usePathname();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (PUBLIC_PORTAL_PATHS.includes(pathname)) {
      setChecked(true);
      return;
    }

    let cancelled = false;
    getMyProfile()
      .then((profile) => {
        if (cancelled) return;
        const mustChangePassword = Boolean(profile.user?.mustChangePassword);
        if (mustChangePassword && pathname !== "/portal/change-password") {
          router.replace("/portal/change-password");
          return;
        }
        setChecked(true);
      })
      .catch((err) => {
        if (cancelled) return;
        if (
          err instanceof ApiError &&
          (err.status === 401 || err.status === 403)
        ) {
          router.replace("/portal/login");
          return;
        }
        setChecked(true);
      });

    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  if (!checked) return null;
  return null;
}
