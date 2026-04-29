import type { UserPreferences } from '@/types';

const PREFS_KEY = 'medguide-prefs';
const LEGACY_PREFS_KEY = 'gastric-cancer-prefs';
const DEFAULT_PREFS: UserPreferences = {
  role: 'patient',
  mode: 'simplified',
  theme: 'dark',
  specialty: 'general',
};

export function getPreferences(): UserPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  const stored = localStorage.getItem(PREFS_KEY) ?? localStorage.getItem(LEGACY_PREFS_KEY);
  if (!stored) return DEFAULT_PREFS;
  try { return { ...DEFAULT_PREFS, ...JSON.parse(stored) }; } catch { return DEFAULT_PREFS; }
}

export function savePreferences(prefs: Partial<UserPreferences>): void {
  if (typeof window === 'undefined') return;
  const current = getPreferences();
  localStorage.setItem(PREFS_KEY, JSON.stringify({ ...current, ...prefs }));
}

export function hasCompletedOnboarding(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('medguide-onboarded') === 'true' || localStorage.getItem('gastric-cancer-onboarded') === 'true';
}

export function setOnboarded(): void {
  localStorage.setItem('medguide-onboarded', 'true');
}
