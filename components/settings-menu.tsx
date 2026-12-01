"use client";

import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePathname, useRouter } from "@/i18n/client";
import { localeFlags, localeNames, locales } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { Check, Monitor, Moon, Settings, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";

const themes = [
	{ value: "light", icon: Sun },
	{ value: "dark", icon: Moon },
	{ value: "system", icon: Monitor },
] as const;

export function SettingsMenu() {
	const { theme, setTheme } = useTheme();
	const router = useRouter();
	const pathname = usePathname();
	const locale = useLocale();
	const t = useTranslations();

	const handleLocaleChange = (newLocale: string) => {
		router.replace(pathname, { locale: newLocale });
	};

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button variant="outline" size="icon" className="group">
					<Settings className="h-[1.2rem] w-[1.2rem] transition-transform duration-500 group-hover:rotate-90 group-data-[state=open]:rotate-90" />
					<span className="sr-only">{t("settings.title")}</span>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="min-w-[170px]">
				<DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
					{t("theme.title")}
				</DropdownMenuLabel>
				<DropdownMenuGroup>
					{themes.map(({ value, icon: Icon }) => (
						<DropdownMenuItem key={value} onClick={() => setTheme(value)} className="gap-2">
							<Icon className="h-4 w-4" />
							<span className="flex-1">{t(`theme.${value}`)}</span>
							<Check className={cn("h-4 w-4 text-primary", theme === value ? "opacity-100" : "opacity-0")} />
						</DropdownMenuItem>
					))}
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
					{t("language.title")}
				</DropdownMenuLabel>
				<DropdownMenuGroup>
					{locales.map((loc) => (
						<DropdownMenuItem key={loc} onClick={() => handleLocaleChange(loc)} className="gap-2">
							<span className="w-4 text-center">{localeFlags[loc]}</span>
							<span className="flex-1">{localeNames[loc]}</span>
							<Check className={cn("h-4 w-4 text-primary", locale === loc ? "opacity-100" : "opacity-0")} />
						</DropdownMenuItem>
					))}
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
