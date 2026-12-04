// Example: records the public TodoMVC demo app on a desktop browser. No backend, so no mocks.
export default {
  baseURL: "https://demo.playwright.dev/todomvc/",
  device: "desktop",
  clock: "2026-01-15T10:30:00",
  voice: { provider: "none" },
  compose: {
    title: "Plan your day",
    subtitle: "A two-minute tour",
    theme: { background: "#1e1b4b", accent: "#a855f7" },
  },
};
