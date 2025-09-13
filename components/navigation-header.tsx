"use client"

import { Button } from "@/components/ui/button"
import { useApp } from "@/contexts/app-context"
import { Globe, Moon, Sun, Languages } from "lucide-react"

export function NavigationHeader() {
  const { language, theme, toggleLanguage, toggleTheme, t } = useApp()

  return (
    <header className="border-b bg-card/50 backdrop-blur-sm">
      <div className="flex h-16 items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <Globe className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">{t("appTitle")}</h1>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={toggleLanguage} className="gap-2">
            <Languages className="h-4 w-4" />
            {language === "en" ? t("english") : t("hindi")}
          </Button>

          <Button variant="ghost" size="sm" onClick={toggleTheme} className="gap-2">
            {theme === "light" ? (
              <>
                <Moon className="h-4 w-4" />
                {t("dark")}
              </>
            ) : (
              <>
                <Sun className="h-4 w-4" />
                {t("light")}
              </>
            )}
          </Button>
        </div>
      </div>
    </header>
  )
}
