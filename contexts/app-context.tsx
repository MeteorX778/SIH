"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"

type Language = "en" | "hi"
type Theme = "light" | "dark"

interface AppContextType {
  language: Language
  theme: Theme
  toggleLanguage: () => void
  toggleTheme: () => void
  t: (key: string) => string
}

const translations = {
  en: {
    appTitle: "FloatChat",
    chatPlaceholder: "Ask about ARGO floats...",
    send: "Send",
    centerLocation: "Center on my location",
    floatDataTooltip: "Real-time float data here",
    language: "Language",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    english: "English",
    hindi: "Hindi",
  },
  hi: {
    appTitle: "फ्लोटचैट",
    chatPlaceholder: "ARGO फ्लोट्स के बारे में पूछें...",
    send: "भेजें",
    centerLocation: "मेरे स्थान पर केंद्रित करें",
    floatDataTooltip: "यहाँ रियल-टाइम फ्लोट डेटा",
    language: "भाषा",
    theme: "थीम",
    light: "हल्का",
    dark: "गहरा",
    english: "अंग्रेजी",
    hindi: "हिंदी",
  },
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>("en")
  const [theme, setTheme] = useState<Theme>("light")

  useEffect(() => {
    // Apply theme to document
    document.documentElement.classList.toggle("dark", theme === "dark")
  }, [theme])

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === "en" ? "hi" : "en"))
  }

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"))
  }

  const t = (key: string): string => {
    return translations[language][key as keyof (typeof translations)["en"]] || key
  }

  return (
    <AppContext.Provider
      value={{
        language,
        theme,
        toggleLanguage,
        toggleTheme,
        t,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider")
  }
  return context
}
