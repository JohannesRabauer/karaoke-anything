/* The songs in the making: what happens to each right now, how far it is, and how long it still takes. */
import { message, t } from "./i18n.js";
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const STAGES = {
  queued: "Waiting for its turn", read: "Reading the file", separate: "Taking the voice out", listen: "Listening to the singing",
  align: "Timing every word", finish: "Finishing up",
};
export const remaining = s => s < 50 ? t("ready in less than a minute") : t("ready in about {0} min", Math.max(1, Math.round(s / 60)));

/** Shows the jobs in a list. Rows stay in place, so that their bars move smoothly. `dismiss(id)` clears a failed one. */
export function showJobs(list, jobs, dismiss) {
  const old = new Map([...list.children].map(li => [li.dataset.id, li]));
  list.replaceChildren(...jobs.map(j => {
    const failed = j.stage === "failed";
    let li = old.get(j.id);
    if (!li || li.classList.contains("failed") !== failed) {
      li = el("li", { className: failed ? "failed" : "" }, el("b"), failed ? dismiss ? el("button", { textContent: t("Dismiss"), onclick: () => dismiss(j.id) }) : "" : el("em"), el("span"));
      if (!failed) li.append(el("progress", { max: 1 }));
      li.dataset.id = j.id;
    }
    li.querySelector("b").textContent = j.title;
    const says = li.querySelector("span");
    if (failed) { says.textContent = message(j.error); return li; }
    says.textContent = [t(STAGES[j.stage] || STAGES.queued), j.setup ? t("the first song also downloads the AI models, about 5 GB") : j.left === null ? "" : remaining(j.left)].filter(Boolean).join(" · ");
    li.querySelector("em").textContent = j.part === null || j.stage === "queued" ? "" : Math.round(j.part * 100) + " %";
    const bar = li.querySelector("progress");
    if (j.part === null) bar.removeAttribute("value"); else bar.value = j.part;
    return li;
  }));
}
