"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/", label: "Tableau de bord", icon: "◧" },
  { href: "/hotel", label: "Fiche hôtel", icon: "⌂" },
  { href: "/types-chambres", label: "Types de chambres", icon: "▦" },
  { href: "/chambres/plan", label: "Plan des étages", icon: "▤" },
  { href: "/chambres", label: "Liste des chambres", icon: "▢" },
  { href: "/tarifs", label: "Tarifs et saisons", icon: "€" },
  { href: "/tarifs/conditions", label: "Offres et annulation", icon: "✓" },
  { href: "/tarifs/simulateur", label: "Simulateur de prix", icon: "∑" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/chambres") return pathname.startsWith("/chambres") && !pathname.startsWith("/chambres/plan");
  if (href === "/tarifs") return pathname === "/tarifs" || pathname.startsWith("/tarifs/saisons");
  if (href === "/tarifs/conditions")
    return ["/tarifs/conditions", "/tarifs/offres", "/tarifs/annulation"].some((p) => pathname.startsWith(p));
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {links.map((l) => {
        const active = isActive(pathname, l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              active ? "bg-teal-800 text-white" : "text-stone-200 hover:bg-white/10"
            }`}
          >
            <span aria-hidden className="w-5 text-center text-base">
              {l.icon}
            </span>
            {l.label}
          </Link>
        );
      })}
      <p className="mt-6 px-3 text-xs uppercase tracking-wide text-stone-400">Prochainement</p>
      {["Réservations et planning", "Housekeeping", "Facturation"].map((label) => (
        <span key={label} className="flex items-center gap-3 px-3 py-2 text-sm text-stone-500">
          <span aria-hidden className="w-5 text-center">·</span>
          {label}
        </span>
      ))}
    </nav>
  );
}

function Brand({ hotelName }: { hotelName: string }) {
  return (
    <Link href="/" className="block">
      <span className="block text-xs uppercase tracking-[0.2em] text-teal-300">PMS</span>
      <span className="block font-serif text-xl text-white">{hotelName}</span>
    </Link>
  );
}

export function Sidebar({ hotelName }: { hotelName: string }) {
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-8 bg-stone-900 px-4 py-6 lg:flex">
      <div className="px-3">
        <Brand hotelName={hotelName} />
      </div>
      <NavLinks />
    </aside>
  );
}

export function MobileBar({ hotelName }: { hotelName: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between bg-stone-900 px-4 py-3 lg:hidden">
        <Brand hotelName={hotelName} />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg px-3 py-2 text-sm font-medium text-white ring-1 ring-white/20"
          aria-expanded={open}
          aria-controls="menu-mobile"
        >
          Menu
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" id="menu-mobile">
          <button
            type="button"
            aria-label="Fermer le menu"
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col gap-6 overflow-y-auto bg-stone-900 px-4 py-5">
            <div className="flex items-center justify-between px-3">
              <Brand hotelName={hotelName} />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-1 text-xl text-stone-300"
                aria-label="Fermer le menu"
              >
                ×
              </button>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
