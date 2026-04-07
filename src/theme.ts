import type { GlobalThemeOverrides } from 'naive-ui'

export const lightThemeOverrides: GlobalThemeOverrides = {
  common: {
    primaryColor: '#171717',
    primaryColorHover: '#27272a',
    primaryColorPressed: '#09090b',
    infoColor: '#2563eb',
    successColor: '#16a34a',
    warningColor: '#ea580c',
    errorColor: '#dc2626',
    borderRadius: '10px',
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
    fontFamilyMono: "'JetBrains Mono', monospace",
    bodyColor: '#ffffff',
    cardColor: '#ffffff',
    modalColor: '#ffffff',
    popoverColor: '#ffffff',
    tableColor: '#ffffff',
    tableHeaderColor: '#fafafa',
    borderColor: '#e5e7eb',
    textColorBase: '#171717',
    textColor1: '#171717',
    textColor2: '#6b7280',
    textColor3: '#9ca3af',
  },
  Card: {
    borderRadius: '10px',
  },
}

export const darkThemeOverrides: GlobalThemeOverrides = {
  common: {
    primaryColor: '#fafafa',
    primaryColorHover: '#e4e4e7',
    primaryColorPressed: '#d4d4d8',
    infoColor: '#60a5fa',
    successColor: '#4ade80',
    warningColor: '#fb923c',
    errorColor: '#f87171',
    borderRadius: '10px',
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
    fontFamilyMono: "'JetBrains Mono', monospace",
    bodyColor: '#171717',
    cardColor: '#0f0f10',
    modalColor: '#0f0f10',
    popoverColor: '#0f0f10',
    tableColor: '#0f0f10',
    tableHeaderColor: '#18181b',
    borderColor: '#27272a',
    textColorBase: '#fafafa',
    textColor1: '#fafafa',
    textColor2: '#a1a1aa',
    textColor3: '#71717a',
  },
  Card: {
    borderRadius: '10px',
  },
}
