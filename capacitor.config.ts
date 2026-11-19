import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.hibiki.studio",
  appName: "Hibiki",
  webDir: "dist",
  backgroundColor: "#f8f9f5",
  server: { androidScheme: "https" },
  android: { allowMixedContent: false },
  plugins: {
    SystemBars: { insetsHandling: "native", style: "LIGHT" },
  },
};

export default config;
