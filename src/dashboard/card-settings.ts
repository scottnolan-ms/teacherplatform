export type DashboardCardSettings = {
  group: 'A' | 'B';
  layout: 'detailed' | 'compact';
  showTextbook: boolean;
  showFocus: boolean;
};

const storageKey = 'dashboard-card-settings';
const defaults: DashboardCardSettings = {
  group: 'A',
  layout: 'detailed',
  showTextbook: false,
  showFocus: false,
};

export function loadCardSettings(): DashboardCardSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (saved) return {
      group: saved.group === 'B' ? 'B' : 'A',
      layout: saved.layout === 'compact' ? 'compact' : 'detailed',
      showTextbook: saved.showTextbook === true,
      showFocus: saved.showFocus === true,
    };
  } catch {
    // Use defaults if storage is unavailable.
  }
  return defaults;
}

export function saveCardSettings(settings: DashboardCardSettings) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(settings));
  } catch {
    // The current dashboard still uses the selected settings.
  }
}
