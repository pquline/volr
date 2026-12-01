"use client";

import { SettingsMenu } from "@/components/settings-menu";
import Branding from "./branding";
import CityToggle from "./city-toggle";

const Header = () => {
  return (
    <header className="sticky top-0 z-40 border-b border-foreground/10 bg-background/70 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
        <Branding />
        <div className="flex items-center gap-3">
          <CityToggle />
          <SettingsMenu />
        </div>
      </div>
    </header>
  );
};

export default Header;
