import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { useTranslation } from "react-i18next";

import { formatDate, formatDateTime } from "./taipei-time";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Hook wrapper for components that want the current i18n language.
// The formatting itself is in taipei-time.ts.
export function useFormatDate() {
  const { i18n } = useTranslation();

  return {
    formatDate: (dateInput: string | Date) =>
      formatDate(dateInput, i18n.language),
    formatDateTime: (dateInput: string | Date) =>
      formatDateTime(dateInput, i18n.language),
  };
}
