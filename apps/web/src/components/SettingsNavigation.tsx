"use client";

import { AppearanceControls, SettingsLayout, type SettingsNavItem } from "@monorise-team/ui";
import { Palette } from "lucide-react";
import { SETTINGS_PATH } from "@/lib/paths";

const ITEMS: SettingsNavItem[] = [
  {
    id: "appearance",
    label: "Wygląd",
    description: "Zmiany widzisz tylko Ty, w tej przeglądarce.",
    href: SETTINGS_PATH,
    icon: <Palette size={16} />,
  },
];

/** Ustawienia w tym samym układzie co w aplikacjach Monorise; kolejne sekcje dodawaj tutaj. */
export function SettingsNavigation() {
  return (
    <SettingsLayout surface="none" items={ITEMS} activeId="appearance">
      <AppearanceControls />
    </SettingsLayout>
  );
}
