// Explore an app while writing a flow: run the flow up to a scene, then print what is on screen.
export async function describePage(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("button, a[href], input, select, textarea, [role=button], [role=radio], [role=checkbox], [role=combobox], [role=option], [role=tab], label, h1, h2, h3")]
      .filter((el) => el.getClientRects().length)
      .map((el) => {
        const role = el.getAttribute("role");
        const value = el.value ? `="${el.value}" ` : "";
        const text = (el.innerText || el.getAttribute("aria-label") || el.placeholder || "").replace(/\s+/g, " ").slice(0, 90);
        const tag = el.tagName.toLowerCase() + (el.type && el.tagName !== "BUTTON" ? `[${el.type}]` : "") + (role ? `[role=${role}]` : "");
        return `${tag}${el.id ? ` #${el.id}` : ""} ${value}${text}`;
      })
      .join("\n")
  );
}
