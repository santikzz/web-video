// A neutral mail app drawn over the page: the inbox slides up, the message opens, then either the
// app comes back (code mails) or a button in the message is tapped (invite or magic-link mails).
// The look is generic on purpose: it must not imitate a real mail product.

function mailOverlay({ from, to, subject, preview, html, time, others, texts }) {
  const root = document.createElement("div");
  root.id = "wv-mail";
  root.style.cssText =
    "position:fixed;inset:0;z-index:2147483000;background:#fff;font-family:system-ui,Roboto,Arial,sans-serif;color:#1f2328;transform:translateY(100%);transition:transform .45s cubic-bezier(.2,.8,.2,1);overflow:hidden";
  const avatar = (size, color, letter) =>
    `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:${size / 2.3}px;flex:none">${letter}</div>`;
  const row = (sender, subj, prev, color, unread) => `
    <div ${unread ? 'id="wv-mail-item"' : ""} style="display:flex;gap:12px;padding:14px 18px;align-items:flex-start;${unread ? "background:#eef3fb" : "color:#5f6368"}">
      ${avatar(40, color, sender[0])}
      <div style="min-width:0;flex:1">
        <div style="display:flex;justify-content:space-between;font-size:15px;${unread ? "font-weight:700" : "color:#3c4043"}"><span>${sender}</span>${unread ? `<span style="font-size:13px;color:#1a73e8">${time}</span>` : ""}</div>
        <div style="font-size:14px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${unread ? "font-weight:700" : ""}">${subj}</div>
        <div style="font-size:14px;color:#5f6368;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${prev}</div>
      </div>
    </div>`;
  root.innerHTML = `
    <div id="wv-mail-list" style="position:absolute;inset:0;transition:transform .4s cubic-bezier(.2,.8,.2,1)">
      <div style="padding:20px 18px 10px;font-size:26px;font-weight:700">${texts.inbox}</div>
      <div style="margin:0 14px 12px;background:#f1f3f4;border-radius:24px;padding:12px 16px;color:#5f6368;font-size:15px">${texts.search}</div>
      ${row(from, subject, preview, "#0a2342", true)}
      ${others.map((o, i) => row(o[0], o[1], o[2], ["#7b8794", "#8a7f72", "#6f8a7a"][i % 3], false)).join("")}
    </div>
    <div id="wv-mail-open" style="position:absolute;inset:0;background:#fff;transform:translateX(100%);transition:transform .4s cubic-bezier(.2,.8,.2,1);overflow:auto">
      <div style="padding:16px 18px;font-size:22px;color:#3c4043">&#x2190;</div>
      <div style="padding:0 18px 12px;font-size:21px;font-weight:600;line-height:1.3">${subject}</div>
      <div style="display:flex;gap:12px;padding:6px 18px 14px;align-items:center">${avatar(36, "#0a2342", from[0])}
        <div><div style="font-weight:700;font-size:15px">${from} <span style="font-weight:400;color:#5f6368;font-size:13px">${time}</span></div>
        <div style="font-size:13px;color:#5f6368">${texts.to} ${to}</div></div></div>
      ${html}
    </div>`;
  document.body.appendChild(root);
  requestAnimationFrame(() => requestAnimationFrame(() => (root.style.transform = "translateY(0)")));
}

const DEFAULT_OTHERS = [
  ["Newsletter", "Weekly digest", "Your updates for this week"],
  ["Calendar", "Appointment confirmed", "See you on Thursday at 10:00"],
  ["Billing", "Invoice available", "Your November invoice is ready"],
];

/**
 * Show a mail and read it.
 * @param {object} h      Session.
 * @param {object} mail   {from, to, subject, preview, html, cta?: CSS selector inside html to tap, read?: ms}
 */
export async function showMail(h, mail) {
  const now = new Date();
  await h.page.evaluate(mailOverlay, {
    from: mail.from,
    to: mail.to ?? "",
    subject: mail.subject,
    preview: mail.preview ?? "",
    html: mail.html,
    time: mail.time ?? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
    others: mail.others ?? DEFAULT_OTHERS,
    texts: { inbox: "Inbox", search: "Search mail", to: "to", ...mail.texts },
  });
  await h.wait(1300);
  await h.tap(h.page.locator("#wv-mail-item"), { after: 100 });
  await h.page.evaluate(() => {
    document.getElementById("wv-mail-list").style.transform = "translateX(-30%)";
    document.getElementById("wv-mail-open").style.transform = "translateX(0)";
  });
  await h.wait(mail.read ?? 3000);
  if (mail.cta) {
    await h.tap(h.page.locator(`#wv-mail-open ${mail.cta}`), { after: 300 });
    return;
  }
  await h.page.evaluate(() => {
    const root = document.getElementById("wv-mail");
    root.style.transform = "translateY(100%)";
    setTimeout(() => root.remove(), 500);
  });
  await h.wait(800);
}
