"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";

type StatCardColor = "green" | "amber" | "blue" | "purple" | "red" | "slate";

const colorClasses: Record<StatCardColor, { bg: string; icon: string }> = {
  green: { bg: "bg-green-50", icon: "text-green-600" },
  amber: { bg: "bg-amber-50", icon: "text-amber-600" },
  blue: { bg: "bg-blue-50", icon: "text-blue-600" },
  purple: { bg: "bg-purple-50", icon: "text-purple-600" },
  red: { bg: "bg-red-50", icon: "text-red-600" },
  slate: { bg: "bg-slate-100", icon: "text-slate-600" },
};

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  sub?: string;
  color?: StatCardColor;
  href?: string;
}

export function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color = "blue",
  href,
}: StatCardProps) {
  const { bg, icon } = colorClasses[color];

  const content = (
    <>
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center ${bg}`}
      >
        <Icon className={`h-5 w-5 ${icon}`} />
      </div>
      <div>
        <p className="text-3xl font-light text-slate-900">{value}</p>
        <p className="text-sm text-slate-600 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </>
  );

  const className =
    "group bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-4 transition-all duration-200 " +
    (href ? "hover:shadow-md hover:-translate-y-0.5 cursor-pointer" : "");

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
}
