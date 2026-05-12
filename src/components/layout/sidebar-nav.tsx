"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SidebarNav({
  items,
}: {
  items: readonly (readonly [string, string])[];
}) {
  const pathname = usePathname();

  return (
    <nav className="space-y-1">
      {items.map(([href, title]) => {
        const active =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={[
              "block rounded-md px-3 py-2 text-sm transition",
              active
                ? "bg-blue-100 font-semibold text-blue-900"
                : "text-slate-700 hover:bg-blue-50 hover:text-blue-800",
            ].join(" ")}
            key={href}
            href={href}
          >
            {title}
          </Link>
        );
      })}
    </nav>
  );
}
