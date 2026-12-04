// Device presets for the recording browser. The frame used in composition is chosen separately.

const ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

export const DEVICES = {
  phone: { viewport: { width: 390, height: 844 }, scale: 3, mobile: true, userAgent: ANDROID_UA, frame: "android" },
  iphone: { viewport: { width: 390, height: 844 }, scale: 3, mobile: true, userAgent: IPHONE_UA, frame: "iphone" },
  android: { viewport: { width: 412, height: 892 }, scale: 3, mobile: true, userAgent: ANDROID_UA, frame: "android" },
  tablet: { viewport: { width: 820, height: 1180 }, scale: 2, mobile: true, userAgent: ANDROID_UA, frame: "none" },
  desktop: { viewport: { width: 1440, height: 900 }, scale: 2, mobile: false, userAgent: undefined, frame: "browser" },
};

export function resolveDevice(device) {
  if (!device) return DEVICES.phone;
  if (typeof device === "string") {
    const preset = DEVICES[device];
    if (!preset) throw new Error(`Unknown device "${device}". Use one of: ${Object.keys(DEVICES).join(", ")}, or an object.`);
    return preset;
  }
  return { ...DEVICES.phone, ...device };
}
