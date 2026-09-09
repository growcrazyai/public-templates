import { useState } from "react";
import { PageHeader } from "../../components/shell/page-header";

type Theme = "system" | "light" | "dark";

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("data-app-theme", theme);
}

export function SettingsPage() {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem("data-app-theme") as Theme | null) ?? "system",
  );
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Settings"
        title="A calm surface for dense work."
        description="Choose the interface theme. Source timezone and measurement units stay explicit in every response."
      />
      <section className="settings-panel">
        <label>
          Interface theme
          <select
            value={theme}
            onChange={(event) => {
              const next = event.target.value as Theme;
              setTheme(next);
              applyTheme(next);
            }}
          >
            <option value="system">Follow system</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <div>
          <strong>Bucket timezone</strong>
          <span>UTC · supplied by aggregate metadata</span>
        </div>
        <div>
          <strong>Measurement unit</strong>
          <span>units · supplied alongside every computed series</span>
        </div>
      </section>
    </div>
  );
}
