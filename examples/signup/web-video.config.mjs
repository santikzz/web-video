// Example: a mobile sign-up flow with a mail code, an ID photo, a face check and a signature.
// The app and its API are both served by mocks/api.mjs, so the example runs offline.
export default {
  baseURL: "https://northwind.example/",
  device: "iphone",
  locale: "en-US",
  clock: "2026-01-15T10:30:00",
  voice: { provider: "none" },
  mocks: {
    api: "./mocks/api.mjs",
    match: (url) => url.hostname === "northwind.example",
  },
  compose: {
    layout: "landscape",
    title: "Open your account",
    subtitle: "Northwind Bank, in three minutes",
    theme: { background: "#042f2e", accent: "#14b8a6" },
  },
};
