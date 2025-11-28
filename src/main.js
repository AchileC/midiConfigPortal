import { createApp } from "vue";
import { createPinia } from "pinia";
import "./assets/style.css";
import App from "./App.vue";
import SvgIcon from "@jamescoyle/vue-icon";
import { syncDesignWithCss } from "./theme/designConstants";

const app = createApp(App);

app.component("SvgIcon", SvgIcon);

const pinia = createPinia();

app.use(pinia);

try {
  syncDesignWithCss();
} catch (e) {
  // ignore
}

app.mount("#app");
