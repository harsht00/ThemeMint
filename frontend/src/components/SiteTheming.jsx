import { useMemo, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import { analyze, makeMapper, rewriteHtml, prepareSite, finalize, mapHex } from "../lib/recolor.js";
import { DEMO_SITE } from "../lib/demoSite.js";
import { download } from "../lib/color.js";
import { useSiteEditor } from "./SiteEditor.jsx";

const MAX = 6 * 1024 * 1024;
const read = (f, asUrl) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; asUrl ? r.readAsDataURL(f) : r.readAsText(f); });

export function useSiteTheme({ roles, dark, device, say, pal }) {
  const [site, setSite] = useState(null);
  const [model, setModel] = useState(null);
  const [view, setView] = useState("themed");
  const [opts, setOpts] = useState({ neutrals: true, scripts: false });
  const [report, setReport] = useState(null);
  const [err, setErr] = useState("");
  const [paste, setPaste] = useState(false);
  const [text, setText] = useState("");
  const [over, setOver] = useState(false);
  const orig = useRef(null), themed = useRef(null);
  const ed = useSiteEditor({ themed, orig, pal, roles });

  const load = async (list) => {
    setErr("");
    try {
      const files = [];
      for (const f of [...list]) {
        if (f.size > MAX) throw new Error(`${f.name} is larger than 6 MB.`);
        if (/\.(html?|css)$/i.test(f.name)) files.push({ name: f.name, text: await read(f) });
        else if (/\.(png|jpe?g|gif|svg|webp|avif|ico)$/i.test(f.name)) files.push({ name: f.name, dataUrl: await read(f, true) });
      }
      const s = prepareSite(files);
      if (!s) throw new Error("Add at least one .html file (you can add its .css and image files too).");
      setModel(null); setReport(null); setSite(s);
    } catch (e) { setErr(e.message); }
  };
  const loadText = (html, name) => { setErr(""); setModel(null); setReport(null); setSite({ name, html, cssFiles: [], images: [] }); };

  const mapper = useMemo(() => (model ? makeMapper(model, roles, { neutrals: opts.neutrals, invert: dark }) : null), [model, roles, opts.neutrals, dark]);
  const themedHtml = useMemo(() => (site && mapper ? rewriteHtml(site.html, mapper) : null), [site, mapper]);

  const onOrig = () => { const d = orig.current?.contentDocument; if (d?.body) { setModel(analyze(d)); intercept(d); } };
  const onThemed = () => {
    const o = orig.current?.contentDocument, t = themed.current?.contentDocument;
    if (o?.body && t?.body && mapper) { setReport({ ...finalize(o, t, mapper, roles) }); ed.attach(); }
  };
  const intercept = (d) => d.addEventListener("click", (e) => { if (e.target.closest?.("a")) e.preventDefault(); });

  const mapping = useMemo(() => (model && mapper ? model.items.slice(0, 10).map((i) => ({ from: i.hex, to: mapHex(mapper, i.hex) })) : []), [model, mapper]);

  const exportThemed = () => {
    const d = themed.current?.contentDocument; if (!d) return;
    download(`themed-${(site.name || "page").replace(/\.html?$/i, "")}.html`, ed.cleanHtml(), "text/html");
    say("Themed page exported");
  };
  const sandbox = opts.scripts ? "allow-same-origin allow-scripts" : "allow-same-origin";
  const frameW = [1280, 820, 390][device];

  const panel = (
    <div className="sx-panel">
      <h3>Your website</h3>
      {!site ? (<>
        <label className={`sx-drop ${over ? "over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); load(e.dataTransfer.files); }}>
          <input type="file" multiple accept=".html,.htm,.css,.png,.jpg,.jpeg,.gif,.svg,.webp" hidden onChange={(e) => { load(e.target.files); e.target.value = ""; }} />
          <Icon name="upload" size={28} /><b>Drop your page here</b><span>or click to choose files</span>
          <small>.html (required) + its .css and images</small>
        </label>
        <div className="sx-row"><button onClick={() => loadText(DEMO_SITE, "demo-cafe.html")}>Try a demo page</button><button onClick={() => setPaste(!paste)}>Paste HTML</button></div>
        {paste && <><textarea className="sx-paste" value={text} onChange={(e) => setText(e.target.value)} placeholder="<!DOCTYPE html> ..." /><button className="primary sx-full" onClick={() => text.trim() && loadText(text, "pasted-page.html")}>Use this page</button></>}
      </>) : (<>
        <div className="sx-file"><div><b>{site.name}</b><small>{site.cssFiles.length} CSS, {site.images.length} images attached</small></div><button onClick={() => { setSite(null); setModel(null); setReport(null); }}>Change</button></div>
        <h3>View</h3>
        <div className="st-seg">{[["themed", "Themed"], ["original", "Original"], ["split", "Split"]].map(([k, l]) => <button key={k} className={view === k ? "on" : ""} onClick={() => setView(k)}>{l}</button>)}</div>
        <h3>Options</h3>
        <label className="st-check"><input type="checkbox" checked={opts.neutrals} onChange={() => setOpts({ ...opts, neutrals: !opts.neutrals })} /> Recolour backgrounds &amp; text</label>
        <label className="st-check"><input type="checkbox" checked={opts.scripts} onChange={() => { setOpts({ ...opts, scripts: !opts.scripts }); setModel(null); }} /> Run the page scripts <small className="sx-warn">only for files you trust</small></label>
        {report && <p className="sx-note">{report.fixes ? `Fixed ${report.fixes} low-contrast text${report.fixes > 1 ? "s" : ""}. ` : "All text is readable. "}{report.overrides ? `${report.overrides} browser-default or external-CSS colours were themed too.` : ""}</p>}
        {!!mapping.length && (<><h3>Colour mapping</h3>
          <div className="sx-map">{mapping.map((m) => <div key={m.from}><i style={{ background: m.from }} title={m.from} /><span>to</span><i style={{ background: m.to }} title={m.to} /><code>{m.to.slice(1)}</code></div>)}</div></>)}
        <p className="sx-hint">Images and photos keep their own colours. Hover and focus styles that come from external CDN files may stay as designed.</p>
      </>)}
      {err && <p className="sx-err" role="alert">{err}</p>}
    </div>
  );

  const stage = !site ? (
    <div className="sx-empty"><div><Icon name="studio" size={40} /></div><h2>Preview your own website</h2><p>Upload an HTML page and ThemeMint recolours it with your palette (backgrounds, text, buttons, borders and gradients) and keeps the text readable.</p><button className="cn-btn" onClick={() => loadText(DEMO_SITE, "demo-cafe.html")}>Try the demo page</button></div>
  ) : (
    <div className="sx-stage"><div className="sx-main">{ed.toolbar}
    <div className="st-frame" style={{ maxWidth: frameW }}>
      <div className="st-chrome"><i /><i /><i /><span>{site.name}</span></div>
      <div className={`sx-frames ${view}`}>
        <div className="sx-zoom" style={ed.zoomStyle}>
        <iframe key={"o" + site.html.length + opts.scripts} ref={orig} title="Original page" className="orig" sandbox={sandbox} srcDoc={site.html} onLoad={onOrig} />
        {themedHtml && <iframe key={"t" + themedHtml.length + themedHtml.slice(0, 40) + themedHtml.slice(-40) + opts.scripts} ref={themed} title="Themed page" className="themed" sandbox={sandbox} srcDoc={themedHtml} onLoad={onThemed} />}
        </div>
        {view === "split" && <><span className="sx-tag l">Original</span><span className="sx-tag r">Themed</span></>}
        {!themedHtml && <div className="sx-loading">Reading your page colours...</div>}
      </div>
    </div></div>{ed.inspector}</div>
  );

  return { panel, stage, active: !!site, exportThemed, canExport: !!themedHtml };
}
