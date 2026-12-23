"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { refreshPushToken, registerServiceWorker } from "@/lib/push";
import { StoreProvider, useStore } from "@/lib/store";
import { AuthScreen } from "./Login";
import { RatePrompt } from "./RatePrompt";

const TABS = [
  { href: "/", label: "Kalendorius", icon: "📅" },
  { href: "/vaistinele/", label: "Vaistinėlė", icon: "💊" },
  { href: "/suvestine/", label: "Suvestinė", icon: "📊" },
  { href: "/nustatymai/", label: "Nustatymai", icon: "⚙️" },
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <Gate>{children}</Gate>
    </StoreProvider>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const { configured, authReady, user, dataReady } = useStore();
  const pathname = usePathname();

  useEffect(() => {
    if (!user) return;
    registerServiceWorker()
      .then(() => refreshPushToken())
      .catch(() => undefined);
  }, [user]);

  if (!configured) {
    return (
      <Centered>
        <p className="text-4xl">🛠️</p>
        <p>Firebase dar nesukonfigūruotas. Žiūrėk README.</p>
      </Centered>
    );
  }
  if (!authReady || (user && !dataReady)) {
    return (
      <Centered>
        <p className="animate-pulse text-4xl">🤕</p>
      </Centered>
    );
  }
  if (!user) return <AuthScreen mode={pathname.startsWith("/registracija") ? "register" : "login"} />;

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col pt-[env(safe-area-inset-top)]">
      <main className="flex-1 px-4 pt-4 pb-28">{children}</main>
      <Nav />
      <RatePrompt />
    </div>
  );
}

function Nav() {
  const pathname = usePathname();
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {TABS.map((tab) => {
          const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href.replace(/\/$/, ""));
          return (
            <li key={tab.href}>
              <Link href={tab.href} className={`flex flex-col items-center gap-0.5 py-2 text-xs ${active ? "font-semibold text-accent" : "text-muted"}`}>
                <span className="text-xl">{tab.icon}</span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">{children}</div>;
}
