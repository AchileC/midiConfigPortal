import { ref, computed } from "vue";

interface BrowserInfo {
  name: string;
  isChromiumBased: boolean;
  isMidiSupported: boolean;
}

export function useBrowserCompatibility() {
  const browserInfo = ref<BrowserInfo>({
    name: "Unknown",
    isChromiumBased: false,
    isMidiSupported: false,
  });

  const showWarning = ref(false);

  const detectBrowser = (): void => {
    const ua = navigator.userAgent;

    if (ua.includes("Chrome") || ua.includes("Chromium")) {
      browserInfo.value.name = ua.includes("Edg")
        ? "Edge"
        : ua.includes("OPR") || ua.includes("Opera")
        ? "Opera"
        : "Chrome";
      browserInfo.value.isChromiumBased = true;
    }
    else if (ua.includes("Firefox")) {
      browserInfo.value.name = "Firefox";
      browserInfo.value.isChromiumBased = false;
    }
    else if (ua.includes("Safari") && !ua.includes("Chrome")) {
      browserInfo.value.name = "Safari";
      browserInfo.value.isChromiumBased = false;
    }

    browserInfo.value.isMidiSupported = !!navigator.requestMIDIAccess;

    showWarning.value = !browserInfo.value.isMidiSupported;
  };

  const warningMessage = computed(() => {
    if (browserInfo.value.name === "Firefox") {
      return "Firefox ne supporte pas l'API Web MIDI. Veuillez utiliser Chrome, Edge ou Opera pour une compatibilité complète.";
    } else if (browserInfo.value.name === "Safari") {
      return "Safari ne supporte pas l'API Web MIDI. Veuillez utiliser Chrome, Edge ou Opera pour une compatibilité complète.";
    }
    return "Votre navigateur ne supporte pas l'API Web MIDI. Veuillez utiliser un navigateur basé sur Chromium (Chrome, Edge, Opera).";
  });

  const dismissWarning = (): void => {
    showWarning.value = false;
  };

  return {
    browserInfo,
    showWarning,
    warningMessage,
    detectBrowser,
    dismissWarning,
  };
}
