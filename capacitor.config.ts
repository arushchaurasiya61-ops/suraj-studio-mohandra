import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.surajstudio.mohandra",
  appName: "Suraj Studio Mohandra",
  webDir: "public",
  server: {
    url: "https://suraj-studio-mohandra.vercel.app",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;