import { message, t } from "./i18n.js";

function send(file, progress) {
  return new Promise((ok, fail) => {
    const r = new XMLHttpRequest();      // fetch can't report upload progress
    r.open("POST", "/api/songs");
    r.setRequestHeader("X-File-Name", encodeURIComponent(file.name));
    r.upload.onprogress = e => progress(e.loaded / e.total);
    r.onload = () => {
      let d = {};
      try { d = JSON.parse(r.response); } catch { /* handled below */ }
      r.status === 200 ? ok(d) : fail(new Error(typeof d.detail === "string" ? message(d.detail) : t("Something went wrong.")));
    };
    r.onerror = () => fail(new Error(t("The karaoke PC can't be reached.")));
    r.send(file);
  });
}

/** Lets people choose or drop files. `say` shows a message, `done` gets the server's answer for each file. */
export function uploads(form, say, done) {
  const input = form.querySelector("input[type=file]");
  let busy = Promise.resolve();
  const add = files => { for (const f of files) busy = busy.then(async () => {
    try {
      const d = await send(f, p => say(t("Adding {0}: {1}%", f.name, Math.round(p * 100)), true));
      say(""); done(d);
    } catch (e) { say(`${f.name}: ${e.message}`); }
  }); };
  input.onchange = () => { add([...input.files]); input.value = ""; };
  form.onsubmit = e => e.preventDefault();
  addEventListener("dragover", e => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); form.classList.add("over"); } });
  addEventListener("dragleave", e => { if (!e.relatedTarget) form.classList.remove("over"); });
  addEventListener("drop", e => { form.classList.remove("over"); if (e.dataTransfer.files.length) { e.preventDefault(); add([...e.dataTransfer.files]); } });
}
