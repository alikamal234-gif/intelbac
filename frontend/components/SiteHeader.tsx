"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

interface SiteHeaderProps {
  uploadHref: string;
}

const NAV_LINKS = [
  { key: "home", label: "Home", href: "/" },
  { key: "how-it-works", label: "How It Works", href: "/how-it-works" },
  { key: "examples", label: "Examples", href: "/examples" },
];

export function SiteHeader({ uploadHref }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (key: string) => {
    if (key === "home") return pathname === "/";
    if (key === "how-it-works") return pathname === "/how-it-works";
    if (key === "examples") return pathname === "/examples";
    return false;
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#E5E7EB] bg-white">
      <div className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex flex-shrink-0 items-center" aria-label="Intellbac home">
          <Image
            src="/logo.png"
            alt="Intellbac"
            width={180}
            height={60}
            priority
            className="h-auto w-[150px] sm:w-[180px]"
          />
        </Link>

        <nav className="hidden items-center gap-9 md:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.key}
              href={link.href}
              className={`text-sm font-medium transition-colors ${
                isActive(link.key)
                  ? "text-[#10B981]"
                  : "text-[#111827] hover:text-[#10B981]"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={uploadHref}
            className="hidden rounded-lg bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#059669] sm:inline-flex"
          >
            Get Started
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#111827] md:hidden"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="border-t border-[#E5E7EB] bg-white px-4 py-3 md:hidden" aria-label="Mobile navigation">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.key}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive(link.key)
                    ? "bg-[#ECFDF5] text-[#10B981]"
                    : "text-[#111827] hover:bg-[#ECFDF5] hover:text-[#10B981]"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href={uploadHref}
              onClick={() => setMenuOpen(false)}
              className="mt-2 rounded-lg bg-[#10B981] px-3 py-2.5 text-center text-sm font-semibold text-white"
            >
              Get Started
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
