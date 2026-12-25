"use client";

import {
  AdaptiveMonoriseMark,
  AppShell,
  Card,
  CommandPalette,
  ShortcutsHelp,
  SidebarCollapseButton,
  SidebarItem,
  SidebarLink,
  SidebarNav,
  SidebarShell,
  ThemeProvider,
  ToastProvider,
  useCommandPalette,
  useHotkeys,
  useSidebar,
  type CommandPaletteGroup,
} from "@monorise-team/ui";
import { Building2, LifeBuoy, LogOut, Settings, Siren } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import {
  EMERGENCY_ACCESS_PATH,
  ORGANIZATIONS_PATH,
  RETAINED_INVOICES_PATH,
  SETTINGS_PATH,
  SUPPORT_ACCESS_PATH,
} from "@/lib/paths";

interface Section {
  href: string;
  label: string;
  icon: ReactNode;
  shortcut: string;
  keywords?: string[];
}

const SECTIONS: readonly Section[] = [
  { href: ORGANIZATIONS_PATH, label: "Firmy", icon: <Building2 size={16} />, shortcut: "g f" },
  {
    href: SUPPORT_ACCESS_PATH,
    label: "Dostęp serwisowy",
    icon: <LifeBuoy size={16} />,
    shortcut: "g d",
    keywords: ["wsparcie", "zgoda"],
  },
  {
    href: EMERGENCY_ACCESS_PATH,
    label: "Dostęp awaryjny",
    icon: <Siren size={16} />,
    shortcut: "g a",
    keywords: ["prośba", "awaria"],
  },
];

const SETTINGS_SECTION: Section = {
  href: SETTINGS_PATH,
  label: "Ustawienia",
  icon: <Settings size={16} />,
  shortcut: "g o",
  keywords: ["wygląd", "motyw", "opcje"],
};

const ALL_SECTIONS: readonly Section[] = [...SECTIONS, SETTINGS_SECTION];

function isActive(pathname: string, href: string): boolean {
  // Strona firmy i faktury usuniętych firm należą do „Firmy”, choć mają adres poza `/`
  if (href === ORGANIZATIONS_PATH) {
    return pathname === "/" || pathname.startsWith("/organizations/") || pathname === RETAINED_INVOICES_PATH;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface PanelShellProps {
  operatorName: string;
  /** Prośby o dostęp awaryjny, które czekają na decyzję. */
  pendingRequests: number;
  children: ReactNode;
}

/**
 * Szkielet panelu jak w MonorisePortal: tło, zwijany pasek boczny, treść na karcie, paleta poleceń (⌘K / Ctrl+K)
 * i skróty `g …`. Strony i formularze zostają po stronie serwera i działają bez JavaScriptu.
 */
export function PanelShell(props: PanelShellProps) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ShellContent {...props} />
      </ToastProvider>
    </ThemeProvider>
  );
}

function ShellContent({ operatorName, pendingRequests, children }: PanelShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const palette = useCommandPalette();
  const [helpOpen, setHelpOpen] = useState(false);
  const signOutForm = useRef<HTMLFormElement>(null);

  const navigate = (href: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    // Zwykły link działa bez JavaScriptu; z JavaScriptem przejście bez przeładowania strony
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    router.push(href);
  };

  useHotkeys(ALL_SECTIONS.map(({ shortcut, href }) => ({ shortcut, handler: () => router.push(href) })));

  const groups = useMemo<CommandPaletteGroup[]>(
    () => [
      {
        id: "go",
        label: "Przejdź do",
        items: ALL_SECTIONS.map(({ href, ...section }) => ({
          ...section,
          id: href,
          onSelect: () => router.push(href),
        })),
      },
      {
        id: "actions",
        label: "Działania",
        items: [
          {
            id: "shortcuts",
            label: "Skróty klawiszowe",
            shortcut: "shift+?",
            onSelect: () => setHelpOpen(true),
          },
          {
            id: "sign-out",
            label: "Wyloguj",
            icon: <LogOut size={16} />,
            onSelect: () => signOutForm.current?.requestSubmit(),
          },
        ],
      },
    ],
    [router],
  );

  const link = (section: Section, count?: number) => (
    <SidebarLink
      key={section.href}
      href={section.href}
      icon={section.icon}
      label={section.label}
      active={isActive(pathname, section.href)}
      onClick={navigate(section.href)}
      {...(count && { count })}
    />
  );

  return (
    <AppShell>
      <SidebarShell
        aria-label="Sekcje panelu"
        footer={
          <div className="flex flex-col gap-1">
            {link(SETTINGS_SECTION)}
            <form ref={signOutForm} method="post" action="/api/auth/sign-out">
              <SidebarItem type="submit" icon={<LogOut size={16} />} label="Wyloguj" />
            </form>
            <SidebarCollapseButton />
          </div>
        }
      >
        <SidebarHeader operatorName={operatorName} />
        <SidebarNav>
          {SECTIONS.map((section) => link(section, section.href === EMERGENCY_ACCESS_PATH ? pendingRequests : 0))}
        </SidebarNav>
      </SidebarShell>

      {/* `relative`: ukryte etykiety (`sr-only`, pozycja absolutna) zostają w przewijanym obszarze */}
      <Card surface="reading" className="relative min-w-0 flex-1 overflow-y-auto">
        <main className="mx-auto flex max-w-4xl flex-col gap-6 p-6">{children}</main>
      </Card>

      <CommandPalette
        open={palette.open}
        onOpenChange={palette.onOpenChange}
        groups={groups}
        placeholder="Szukaj w panelu…"
        emptyText="Nic nie pasuje."
      />
      <ShortcutsHelp
        open={helpOpen}
        onOpenChange={setHelpOpen}
        bindShortcut
        categories={[
          {
            category: "Ogólne",
            items: [
              { label: "Paleta poleceń", shortcut: "mod+k" },
              { label: "Skróty klawiszowe", shortcut: "shift+?" },
            ],
          },
          { category: "Przejdź do", items: ALL_SECTIONS.map(({ label, shortcut }) => ({ label, shortcut })) },
        ]}
      />
    </AppShell>
  );
}

/** Znak Monorise i zalogowany operator; po zwinięciu sam znak z nazwą dla czytników ekranu. */
function SidebarHeader({ operatorName }: { operatorName: string }) {
  const { collapsed } = useSidebar();
  if (collapsed) {
    return (
      <div className="flex justify-center pt-3 pb-2">
        <AdaptiveMonoriseMark size={28} alt="Panel operatorów Monorise" />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2.5 px-3 pt-3 pb-2">
      <AdaptiveMonoriseMark size={32} alt="" />
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase tracking-wide text-text-tertiary">Panel operatorów</p>
        <p className="truncate text-sm font-semibold text-text-primary">{operatorName}</p>
      </div>
    </div>
  );
}
