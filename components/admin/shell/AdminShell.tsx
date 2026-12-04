"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import OrderNotificationBell from "./OrderNotificationBell";
import SignOutButton from "@/components/SignOutButton";
import {
  Activity, ArrowUpRight, Banknote, BookOpen, BriefcaseBusiness,
  ClipboardCheck, FileText, FlaskConical, FolderKanban, Handshake,
  Layoutড্যাশবোর্ড, Leaf, Menu, Package, Search, সেটিংস, ShieldCheck,
  ShoppingCart, Sprout, TrendingUp, Truck, ব্যবহারকারী, Wallet, X, ChevronRight,
  type LucideIcon,
} from "lucide-react";

type NavItem = { label: string; href: string; icon: LucideIcon };
type NavGroup = { label: string; items: NavItem[] };

const groups: NavGroup[] = [
  { label: "সারসংক্ষেপ", items: [
    { label: "ড্যাশবোর্ড", href: "/admin", icon: Layoutড্যাশবোর্ড },
    { label: "কমান্ড সেন্টার", href: "/admin/command-center", icon: Activity },
    { label: "চাহিদা ও RFQ", href: "/admin/demand-intelligence", icon: Handshake },
  ]},
  { label: "মার্কেটপ্লেস", items: [
    { label: "পণ্য", href: "/admin/products", icon: Package },
    { label: "ক্যাটাগরি", href: "/admin/categories", icon: FolderKanban },
    { label: "বীজ তথ্য", href: "/admin/seed-information", icon: Sprout },
    { label: "অর্ডার", href: "/admin/orders", icon: ShoppingCart },
    { label: "ফসল", href: "/admin/harvest", icon: Sprout },
    { label: "গাছ ও চারা", href: "/admin/plant-market-products", icon: Leaf },
    { label: "গাছ ও চারার যাচাই", href: "/admin/plant-market-applications", icon: ShieldCheck },
    { label: "সবুজ বিনিময়", href: "/admin/green-exchange", icon: Leaf },
    { label: "Custom অর্ডার & RFQ", href: "/admin/custom-orders", icon: Handshake },
  ]},
  { label: "ব্যবহারকারী ও পরিচালনা", items: [
    { label: "ব্যবহারকারী", href: "/admin/users", icon: ব্যবহারকারী },
    { label: "পরিচয় যাচাই", href: "/admin/identity-verification", icon: ShieldCheck },
    { label: "বিক্রেতার আবেদন", href: "/admin/seller-applications", icon: ClipboardCheck },
    { label: "বিক্রেতার প্রবেশাধিকার", href: "/admin/seller-access", icon: ShieldCheck },
    { label: "পরিবহন", href: "/admin/transport", icon: Truck },
    { label: "চাকরি", href: "/admin/jobs", icon: BriefcaseBusiness },
  ]},
  { label: "অর্থ ও হিসাব", items: [
    { label: "অর্থের সারসংক্ষেপ", href: "/admin/finance", icon: Wallet },
    { label: "রিপোর্ট", href: "/admin/reports", icon: Banknote },
  ]},
  { label: "কনটেন্ট ও প্রবৃদ্ধি", items: [
    { label: "প্রবন্ধ", href: "/admin/articles", icon: BookOpen },
    { label: "কনটেন্ট স্টুডিও", href: "/admin/content-studio", icon: FlaskConical },
    { label: "AI কনটেন্ট", href: "/admin/ai-content", icon: Activity },
    { label: "কনটেন্টের খসড়া", href: "/admin/content-drafts", icon: FileText },
    { label: "প্রবৃদ্ধি বিশ্লেষণ", href: "/admin/growth-intelligence", icon: TrendingUp },
    { label: "SEO ড্যাশবোর্ড", href: "/admin/seo", icon: Search },
    { label: "SEO পেজ", href: "/admin/seo-pages", icon: Search },
    { label: "সার্চ বিশ্লেষণ", href: "/admin/search-intelligence", icon: Search },
    { label: "সুযোগ", href: "/admin/opportunities", icon: Handshake },
    { label: "সার্চের সুযোগ", href: "/admin/search-intelligence/opportunities", icon: TrendingUp },
  ]},
  { label: "সিস্টেম ও নিয়ন্ত্রণ", items: [
    { label: "প্রবেশাধিকার নিয়ন্ত্রণ", href: "/admin/access-control", icon: ShieldCheck },
    { label: "অডিট লগ", href: "/admin/audit", icon: ClipboardCheck },
    { label: "সেটিংস", href: "/admin/settings", icon: সেটিংস },
  ]},
];

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function keepFocusInside(event: React.KeyboardEvent<HTMLElement>) {
  if (event.key !== "Tab") return;
  const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!first || !last) return;
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function Navigation({ onNavigate, pathname, query }: { onNavigate?: () => void; pathname: string; query: string }) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const visibleGroups = groups.map((group) => ({
    ...group,
    items: group.items.filter((item) => !normalizedQuery || item.label.toLocaleLowerCase().includes(normalizedQuery) || group.label.toLocaleLowerCase().includes(normalizedQuery)),
  })).filter((group) => group.items.length > 0);

  return (
    <nav aria-label="অ্যাডমিন নেভিগেশন" className="space-y-6">
      {visibleGroups.map((group) => (
        <section key={group.label}>
          <h2 className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-100/45">{group.label}</h2>
          <ul className="space-y-1">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined} title={item.label}
                    className={`group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300 ${active ? "bg-lime-300 text-[#173b2d] shadow-[0_5px_18px_rgba(190,242,100,0.12)]" : "text-emerald-50/75 hover:bg-white/[0.08] hover:text-white"}`}>
                    {active && <span aria-hidden="true" className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#173b2d]" />}
                    <Icon aria-hidden="true" size={17} className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {active && <ChevronRight aria-hidden="true" size={15} />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {visibleGroups.length === 0 && <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-4 text-xs leading-5 text-emerald-50/65">কোনো matching page পাওয়া যায়নি। অন্য নামে search করুন।</p>}
    </nav>
  );
}

export default function AdminShell({ children, adminName }: { children: React.ReactNode; adminName: string }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [navQuery, setNavQuery] = useState("");
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const commandPreviousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerCloseRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      drawerTriggerRef.current?.focus();
    };
  }, [drawerOpen]);

  useEffect(() => {
    if (commandOpen) return;
    const previousFocus = commandPreviousFocusRef.current;
    if (previousFocus?.isConnected) previousFocus.focus();
    commandPreviousFocusRef.current = null;
  }, [commandOpen]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => {
          if (!open) commandPreviousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          return !open;
        });
        setCommandQuery("");
      }
      if (event.key === "Escape") {
        setCommandOpen(false);
        setCommandQuery("");
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);
  const currentItem = useMemo(() => groups.flatMap((group) => group.items).find((item) => isActive(pathname, item.href)), [pathname]);
  const currentGroup = groups.find((group) => group.items.some((item) => item.href === currentItem?.href));
  const pageTitle = currentItem?.label ?? "অ্যাডমিন ওয়ার্কস্পেস";
  const mobilePageTitle = pageTitle === "কমান্ড সেন্টার" ? "Command" : pageTitle === "Custom অর্ডার & RFQ" ? "Custom RFQ" : pageTitle === "পরিচয় যাচাই" ? "Identity" : pageTitle === "বিক্রেতার আবেদন" ? "Sellers" : pageTitle === "গাছ ও চারার যাচাই" ? "Plant verification" : pageTitle === "প্রবৃদ্ধি বিশ্লেষণ" ? "Growth" : pageTitle;
  const commandItems = useMemo(() => groups.flatMap((group) => group.items.map((item) => ({ ...item, group: group.label })))
    .filter((item) => !commandQuery.trim() || `${item.label} ${item.group} ${item.href}`.toLowerCase().includes(commandQuery.trim().toLowerCase())), [commandQuery]);

  const sidebarContent = (mobile = false) => (
    <>
      <div className="border-b border-white/[0.08] px-4 pb-4 pt-5">
        <Link href="/admin" onClick={mobile ? () => setDrawerOpen(false) : undefined} className="flex items-center gap-3" aria-label="AGRIVA Admin home">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-lime-300 text-sm font-black tracking-tight text-[#173b2d] shadow-sm">A</span>
          <span className="min-w-0">
            <span className="block text-[17px] font-black tracking-[0.12em] text-white">AGRIVA</span>
            <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.2em] text-emerald-100/45">অ্যাডমিন ওয়ার্কস্পেস</span>
          </span>
        </Link>
      </div>
      <div className="px-3 pb-3 pt-4">
        <label className="flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 text-emerald-100/55 focus-within:border-lime-300/60 focus-within:ring-2 focus-within:ring-lime-300/15">
          <Search size={15} aria-hidden="true" />
          <input value={navQuery} onChange={(event) => setNavQuery(event.target.value)} placeholder="পেজ খুঁজুন..." aria-label="অ্যাডমিন পেজ খুঁজুন"
            className="min-w-0 flex-1 bg-transparent text-xs font-medium text-white outline-none placeholder:text-emerald-100/40" />
          
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-5 pt-2">
        <Navigation pathname={pathname} query={navQuery} onNavigate={mobile ? () => setDrawerOpen(false) : undefined} />
      </div>
      <div className="border-t border-white/[0.08] p-3">
        <Link href="/dashboard" onClick={mobile ? () => setDrawerOpen(false) : undefined} className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-xs font-semibold text-emerald-50/70 transition hover:bg-white/[0.08] hover:text-white">
          <ArrowUpRight size={16} /> ব্যবহারকারী ড্যাশবোর্ড <span className="ml-auto text-emerald-100/35">↗</span>
        </Link>
      </div>
    </>
  );

  return (
    <div className="admin-shell min-h-screen bg-[var(--admin-canvas)] text-[var(--admin-ink)]">
      <aside className="admin-sidebar fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-white/[0.08] text-white shadow-[8px_0_32px_rgba(16,47,37,0.06)] lg:flex">
        {sidebarContent()}
      </aside>

      <div className="min-w-0 lg:pl-[248px]">
        <header className="admin-topbar sticky top-0 z-20 border-b bg-white/90 backdrop-blur-xl">
          <div className="flex min-h-[72px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button ref={drawerTriggerRef} type="button" onClick={() => setDrawerOpen(true)} aria-label="অ্যাডমিন নেভিগেশন খুলুন" aria-expanded={drawerOpen} aria-controls="admin-mobile-navigation"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#e0e8dd] text-[#17452f] transition hover:bg-[#f1f6ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 lg:hidden">
                <Menu size={19} />
              </button>
              <div className="min-w-0">
                <p className="hidden items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#64766a] sm:flex">
                  <span>AGRIVA</span><ChevronRight size={11}/><span>{currentGroup?.label ?? "Workspace"}</span>
                </p>
                <h1 className="truncate text-[15px] font-extrabold tracking-tight text-[#173b2d] sm:mt-1 sm:text-[17px]"><span className="sm:hidden">{mobilePageTitle}</span><span className="hidden sm:inline">{pageTitle}</span></h1>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <button type="button" onClick={() => { commandPreviousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; setCommandOpen(true); setCommandQuery(""); }} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-[#e4ebe1] bg-[#f8faf6] px-2 text-xs font-semibold text-[#607266] transition hover:border-[#b9d2b4] hover:bg-white sm:px-3" aria-label="দ্রুত নেভিগেশন খুলুন">
                <Search size={16} aria-hidden="true" /> <span className="hidden sm:inline">দ্রুত যান</span><kbd className="hidden rounded-md border border-[#dce6d9] bg-white px-1.5 py-0.5 text-[10px] sm:inline">⌘ K</kbd>
              </button>
              <OrderNotificationBell />
              <div className="hidden h-8 w-px bg-[#e7ede4] sm:block" />
              <div className="flex items-center gap-2 rounded-xl border border-[#e8eee5] bg-[#f8faf6] px-2 py-1.5 sm:px-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#dcebd8] text-xs font-black text-[#17452f]">{adminName.trim().charAt(0).toUpperCase() || "A"}</span>
                <span className="hidden max-w-36 truncate text-xs font-bold text-[#365747] sm:block">{adminName}</span>
              </div>
              <SignOutButton />
            </div>
          </div>
        </header>
        <div className="admin-workspace min-h-[calc(100vh-72px)] min-w-0">{children}</div>
      </div>

      {commandOpen && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center bg-[#0b2118]/55 px-3 pt-[12vh] backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCommandOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="admin-command-title" onKeyDown={keepFocusInside} className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#dce7d8] bg-white shadow-2xl">
            <div className="border-b border-[#e8eee5] p-4">
              <p id="admin-command-title" className="mb-2 text-[10px] font-extrabold uppercase tracking-[.16em] text-[#64766a]">AGRIVA কন্ট্রোল সেন্টার · দ্রুত নেভিগেশন</p>
              <div className="flex items-center gap-3">
                <Search size={18} className="shrink-0 text-[#64766a]" />
                <input autoFocus value={commandQuery} onChange={(event) => setCommandQuery(event.target.value)} placeholder="যেকোনো অ্যাডমিন মডিউল খুঁজুন…" aria-label="অ্যাডমিন মডিউল খুঁজুন" className="min-h-11 min-w-0 flex-1 border-0 bg-transparent text-sm font-semibold text-[#173b2d] outline-none placeholder:text-[#64766a]" />
                <kbd className="rounded-md border border-[#e1e9de] bg-[#f7faf5] px-2 py-1 text-[10px] text-[#64766a]">ESC</kbd>
              </div>
            </div>
            <div className="admin-scrollbar max-h-[55vh] overflow-y-auto p-2">
              {commandItems.map((item) => {
                const Icon = item.icon;
                return <Link key={item.href} href={item.href} onClick={() => setCommandOpen(false)} className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-[#294d39] transition hover:bg-[#f1f7ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#edf5e9] text-[#276442]"><Icon size={16} /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate">{item.label}</span><span className="block truncate text-[10px] font-medium text-[#64766a]">{item.group}</span></span>
                  <span className="text-[10px] text-[#64766a]">{item.href}</span>
                </Link>;
              })}
              {commandItems.length === 0 && <p className="px-4 py-8 text-center text-sm text-[#64766a]">কোনো module পাওয়া যায়নি। অন্য keyword দিয়ে খুঁজুন।</p>}
            </div>
            <div className="flex items-center justify-between border-t border-[#e8eee5] bg-[#fbfcfa] px-4 py-3 text-[10px] text-[#64766a]"><span>মডিউলে যান</span><span>Ctrl / ⌘ + K · বন্ধ করতে Esc চাপুন</span></div>
          </section>
        </div>
      )}

      {drawerOpen && (
        <div id="admin-mobile-navigation" role="dialog" aria-modal="true" aria-label="অ্যাডমিন নেভিগেশন" className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="নেভিগেশন বন্ধ করুন" onClick={() => setDrawerOpen(false)} className="absolute inset-0 bg-[#0b2118]/65 backdrop-blur-[2px]" />
          <aside onKeyDown={keepFocusInside} className="admin-sidebar relative flex h-full w-[min(88vw,340px)] flex-col text-white shadow-2xl">
            <div className="absolute right-3 top-5 z-10">
              <button ref={drawerCloseRef} type="button" onClick={() => setDrawerOpen(false)} aria-label="নেভিগেশন বন্ধ করুন" className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-white/75 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300"><X size={18} /></button>
            </div>
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </div>
  );
}
