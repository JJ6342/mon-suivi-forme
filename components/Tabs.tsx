"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  ["/", "Aujourd'hui"],
  ["/activites", "Activités"],
  ["/nutrition", "Nutrition"],
  ["/sommeil", "Sommeil"],
  ["/reglages", "Réglages"],
] as const;

export default function Tabs() {
  const path = usePathname();
  return (
    <nav className="tabs scroll">
      {TABS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
