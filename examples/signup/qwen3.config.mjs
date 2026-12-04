import base from "./web-video.config.mjs";

export default {
  ...base,
  voice: {
    provider: "qwen3",
    voice: "Warm, friendly female narrator in her thirties, clear American accent, calm pace, smiling tone",
    lang: "english",
  },
};
