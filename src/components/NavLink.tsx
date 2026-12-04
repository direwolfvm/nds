"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, code, label, shut, exact }: { href: string; code: string; label: string; shut?: boolean; exact?: boolean }) {
  const path = usePathname();
  const on = exact ? path === href : path === href || path.startsWith(href + "/");
  return (
    <Link href={href} className={`${on ? "on" : ""} ${shut ? "shut" : ""}`}>
      <span className="code">{code}</span>{label}
    </Link>
  );
}
