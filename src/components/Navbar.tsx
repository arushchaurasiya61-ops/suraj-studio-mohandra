import Link from "next/link";
import { useState } from "react";

export interface NavbarLink {
  label: string;
  href: string;
  dropdown?: NavbarDropdownItem[];
}

export interface NavbarDropdownItem {
  label: string;
  href: string;
}

export const NavbarLinks: NavbarLink[] = [
  { label: "Home", href: "/" },
  {
    label: "Portfolio",
    href: "/portfolio",
    dropdown: [
      { label: "Wedding Gallery", href: "/portfolio" },
      { label: "Engagement", href: "/portfolio" },
      { label: "Pre-Wedding", href: "/portfolio" },
    ],
  },
  {
    label: "Packages",
    href: "/packages",
    dropdown: [
      { label: "Silver", href: "/packages" },
      { label: "Gold", href: "/packages" },
      { label: "Royal", href: "/packages" },
    ],
  },
  { label: "Services", href: "/services" },
  { label: "Contact", href: "/contact" },
];

export const Navbar: React.FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <nav className="bg-gray-900/80 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/">
            <h1 className="text-2xl font-bold text-white">
              Suraj Studio Mohandra
            </h1>
          </Link>
        </div>

        <button
          type="button"
          className="nav-toggle hidden lg:block"
          aria-label="Open menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <span className="sr-only">Open menu</span>
        </button>

        <div
          className={`hidden lg:block ${open ? "block" : "hidden"} w-full`}
          aria-label="Main menu"
        >
          <ul className="flex gap-8">
            {NavbarLinks.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="text-white hover:text-primary transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:hidden flex items-center gap-2 px-4 py-2 rounded-full hover:bg-primary/10 transition-colors" onClick={() => setOpen(true)}>
          <span className="sr-only">Menu</span>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center">
          <ul className="flex flex-col gap-8 w-full max-w-md">
            {NavbarLinks.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="text-white text-xl py-4 px-6 rounded-lg hover:bg-primary/10 transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                className="w-full py-3 px-6 bg-primary text-white rounded-md hover:bg-primary/90 transition-colors"
                onClick={() => setOpen(false)}
              >
                Close Menu
              </button>
            </li>
          </ul>
        </div>
      )}

      {/* Desktop dropdowns */}
      {open &&
        NavbarLinks
          .filter((link) => link.dropdown)
          .map((link) => (
            <div
              key={link.label}
              className="relative flex items-center gap-2 py-2 px-4 hover:bg-primary/10 transition-colors"
            >
              <Link
                href={link.href}
                className="text-white font-medium hover:text-primary transition-colors"
              >
                {link.label}
              </Link>
              <svg
                className="w-4 h-4 text-white"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M7 10l5 5 5-5" />
              </svg>
            </div>
          ))}
    </nav>
  );
};