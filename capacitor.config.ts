import type { CapacitorConfig } from "@capacitor/cli";

// Android and iOS wrappers use the same fully bundled offline web game.
const config: CapacitorConfig = {
  appId: "ng.japagame.app",
  appName: "Japa: The Great Escape",
  webDir: "android-web",
  backgroundColor: "#09090b",
  android: { allowMixedContent: false },
};

export default config;
