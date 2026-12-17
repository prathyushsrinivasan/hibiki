import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.hibiki.studio",
  appName: "Hibiki",
  webDir: "dist",
  backgroundColor: "#ffe964",
  server: { androidScheme: "https" },
  android: { allowMixedContent: false },
  plugins: {
    SystemBars: {
      insetsHandling: "css",
      initialViewportFitValueHint: "cover",
      style: "LIGHT",
    },
  },
};

export default config;
