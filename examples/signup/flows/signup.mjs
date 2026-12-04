import { CODE } from "../mocks/api.mjs";

export const meta = {
  name: "signup",
  camera: { card: "assets/id-card.svg" },
};

const EMAIL = "ana@example.com";

const codeMail = (code) => `
  <div style="padding:20px 16px;font-family:system-ui,Arial,sans-serif;color:#0f172a">
    <div style="font-size:22px;font-weight:800;color:#0f766e;margin-bottom:16px">Northwind Bank</div>
    <p style="font-size:16px;margin:0 0 14px">Use this code to continue opening your account:</p>
    <div style="display:inline-block;border:1.5px solid #cbd5e1;border-radius:12px;padding:12px 18px;font-size:30px;font-weight:800;letter-spacing:.25em">${code}</div>
    <p style="font-size:13px;color:#64748b;margin-top:18px">The code expires in 10 minutes.</p>
  </div>`;

export default async function flow(h) {
  const page = () => h.page;
  const next = () => page().locator("#next");

  await h.goto("/");

  await h.scene("email", { title: "Enter your email", say: "Enter your email address and tap Continue." }, async () => {
    await h.type(page().getByLabel("Email"), EMAIL);
    await h.tap(next());
  });

  await h.scene("code", { title: "Confirm the code", say: "We send you a six-digit code. Open the email and type the code in the app." }, async () => {
    await h.wait(800);
    await h.showMail({ from: "Northwind Bank", to: EMAIL, subject: "Your verification code", preview: `Your code is ${CODE}`, html: codeMail(CODE) });
    await h.type(page().getByLabel("Digit 1"), CODE, { delay: 160 });
    await h.tap(next());
  });

  await h.scene("plan", { title: "Choose a plan", say: "Choose the plan that fits you. You can change it later." }, async () => {
    await h.tap(page().getByRole("radio", { name: /Plus/ }));
    await h.tap(next());
  });

  await h.scene("id", { title: "Photo of your ID", say: "Hold your ID card inside the frame and take the photo." }, async () => {
    await h.wait(2500);
    await h.tap(next(), { after: 1500 });
    await h.tap(next());
  });

  await h.scene("face", { title: "Face check", say: "Look at the camera and follow the hints on the screen." }, async () => {
    await h.faceScan({
      image: "assets/face.svg",
      during: async () => {
        await next().evaluate((b) => b.click());
        await page().locator("canvas.sign").waitFor();
      },
    });
  });

  await h.scene("sign", { title: "Sign and submit", say: "Sign with your finger and submit the application." }, async () => {
    await h.sign(page().locator("canvas.sign"));
    await h.tap(next());
  });

  await h.scene("done", { title: "Done", say: "That is all. We review your application and email you within a day." });
}
