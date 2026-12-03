export type LanguageSetting = 'vi' | 'en';
export type Locale = LanguageSetting;
export type ResponseLanguageSetting = 'auto' | Locale;

export const LANGUAGE_SETTINGS = ['vi', 'en'] as const satisfies readonly LanguageSetting[];
export const RESPONSE_LANGUAGE_SETTINGS = ['auto', 'vi', 'en'] as const satisfies readonly ResponseLanguageSetting[];

export function isLanguageSetting(value: unknown): value is LanguageSetting {
  return typeof value === 'string' && LANGUAGE_SETTINGS.includes(value as LanguageSetting);
}

export function normalizeLanguageSetting(value: unknown): LanguageSetting {
  return isLanguageSetting(value) ? value : 'vi';
}

export function isResponseLanguageSetting(value: unknown): value is ResponseLanguageSetting {
  return typeof value === 'string' && RESPONSE_LANGUAGE_SETTINGS.includes(value as ResponseLanguageSetting);
}

export function normalizeResponseLanguageSetting(value: unknown): ResponseLanguageSetting {
  return isResponseLanguageSetting(value) ? value : 'auto';
}

export function resolveLocale(language: LanguageSetting): Locale {
  return language;
}
