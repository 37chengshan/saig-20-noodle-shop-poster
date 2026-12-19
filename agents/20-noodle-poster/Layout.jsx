import React from "react";
import "./layout.css";

export const layouts = ["留白", "夜市", "画报", "复古"];
export const swatches = ["#b52629", "#1c6461", "#c67a27", "#293950"];
const names = ["红", "青", "橙", "蓝"];
export function artDirection(text, old = {}) {
  const next = {};
  const layout = [
    /留白|清爽|极简|简洁|干净/,
    /夜市|黑金|暗色|深色|夜景|黑底/,
    /画报|杂志|大图|满版|封面/,
    /复古|怀旧|老报纸|老上海|民国/,
  ].findIndex((r) => r.test(text));
  if (layout >= 0) next.layout = layout;
  else if (/重新设计|美化|再优化|换个?风格|换一?版|换个?排版/.test(text))
    next.layout = ((old.layout ?? 0) + 1) % 4;
  const accent = [
    /红色|朱红|酒红|红调/,
    /青色|墨绿|绿色|石青/,
    /金色|橙色|暖黄|黑金/,
    /蓝色|藏蓝|靛蓝/,
  ].findIndex((r) => r.test(text));
  if (accent >= 0) next.accent = accent;
  if (/标题.*(放大|大一点|加大)/.test(text)) next.scale = 1.17;
  if (/标题.*(缩小|小一点)/.test(text)) next.scale = 0.82;
  return next;
}
export function PosterOptions({ c, change, open, busy }) {
  const set = (patch) => {
    change({ ...patch, started: true, posterPick: 0 });
    open?.();
  };
  return (
    <div className="noodle-options">
      <div className="noodle-looks" role="group" aria-label="海报排版">
        {layouts.map((name, i) => (
          <button
            key={name}
            disabled={busy}
            aria-pressed={c.layout === i}
            onClick={() => set({ layout: i })}
          >
            <span className={"mini-poster mini-" + i}>
              <img
                alt=""
                src={"/artworks/poster-" + ((i % 2) + 1) + "-preview.png"}
              />
              <i />
              <i />
            </span>
            {name}
          </button>
        ))}
      </div>
      <div className="noodle-palette">
        {swatches.map((tone, i) => (
          <button
            title={names[i] + "色"}
            aria-label={names[i] + "色"}
            key={tone}
            disabled={busy}
            aria-pressed={c.accent === i}
            onClick={() => set({ accent: i })}
          >
            <span style={{ "--tone": tone }} />
          </button>
        ))}
        <span style={{ flex: 1 }} />
        <label>
          字级
          <input
            type="range"
            min="75"
            max="125"
            disabled={busy}
            value={Math.round(100 * (c.scale || 1))}
            onChange={(e) =>
              change({
                scale: +e.target.value / 100,
                started: true,
                posterPick: 0,
              })
            }
          />
        </label>
      </div>
      {c.started && (
        <div className="noodle-copy">
          {[
            ["title", "标题", 40],
            ["subtitle", "副标题", 64],
            ["price", "价格", 54],
          ].map(([key, label, max]) => (
            <label key={key}>
              {label}
              <input
                disabled={busy}
                value={
                  c[key] ??
                  {
                    title: "一碗鱼籽，满口鲜香",
                    subtitle: "手工碱面 · 现炒鱼籽肉酱",
                    price: "招牌鱼籽炸酱面 18 元 / 份",
                  }[key]
                }
                maxLength={max}
                onChange={(e) =>
                  change({ [key]: e.target.value, posterPick: 0 })
                }
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// The preview and the printable file share the same editable SVG.
export function compose(doc, options, fields) {
  const el = doc.documentElement,
    image = doc.querySelector("image")?.getAttribute("href");
  if (!image) throw Error("缺少主图");
  const { layout = 0, scale = 1 } = options,
    ink = swatches[options.accent ?? (layout === 1 ? 2 : 0)],
    dark = layout === 1;
  const bg = dark ? "#171919" : layout === 3 ? "#faf2df" : "#ffffff",
    black = dark ? "#fff8ee" : "#232421";
  const accent = dark
    ? ["#ff736a", "#79d5be", "#f7bf69", "#97bdfb"][options.accent ?? 2]
    : ink;
  const serif = layout === 3 || layout === 0;
  const font = serif
    ? "Songti SC,STSong,Noto Serif CJK SC,serif"
    : "PingFang SC,Noto Sans CJK SC,sans-serif";
  el.replaceChildren();
  el.setAttribute("viewBox", "0 0 1400 1980");
  el.setAttribute("data-aigc", "generated-by-AI");
  const add = (tag, attrs, value) => {
    const node = doc.createElementNS(el.namespaceURI, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (value != null) node.textContent = value;
    el.append(node);
    return node;
  };
  const rect = (x, y, width, height, fill) =>
    add("rect", { x, y, width, height, fill });
  const photo = (x, y, width, height) =>
    add("image", {
      x,
      y,
      width,
      height,
      href: image,
      preserveAspectRatio: "xMidYMid slice",
    });
  const line = (
    s,
    x,
    y,
    sz,
    color,
    max = 1220,
    anchor = "start",
    weight = 600,
  ) =>
    add(
      "text",
      {
        x,
        y,
        "text-anchor": anchor,
        "font-family": font,
        "font-weight": weight,
        "font-size": Math.floor(
          Math.min(sz, max / Math.max(1, Array.from(s).length)),
        ),
        fill: color,
      },
      s,
    );
  const { title, subtitle, price, cta } = fields;
  let cut = title.search(/[，,。·！]/);
  if (cut < 1 || cut >= title.length - 1) cut = Math.ceil(title.length / 2);
  const first = title.slice(0, cut),
    second = title.slice(cut).replace(/^[，,。·！]/, "");
  rect(0, 0, 1400, 1980, bg);
  const brand = "陶仙居 · 鱼籽炸酱面";
  if (layout === 1) {
    photo(0, 0, 1400, 1060);
    rect(80, 1130, 112, 12, accent);
    line(brand, 80, 1220, 41, accent);
    line(first, 76, 1395, 135 * scale, black);
    line(second, 76, 1570, 135 * scale, accent);
    line(subtitle, 80, 1650, 38, black);
  } else if (layout === 2) {
    photo(0, 0, 1400, 1980);
    rect(0, 0, 1400, 205, ink);
    line(brand, 70, 132, 78, "white");
    rect(54, 1210, 1292, 716, bg);
    line(first, 104, 1390, 126 * scale, ink, 1170);
    line(second, 104, 1555, 126 * scale, black, 1170);
    line(subtitle, 108, 1642, 40, black, 1160);
  } else if (layout === 3) {
    add("rect", {
      x: 38,
      y: 38,
      width: 1324,
      height: 1904,
      fill: "none",
      stroke: ink,
      "stroke-width": 6,
    });
    line(brand, 700, 142, 62, ink, 1100, "middle");
    rect(92, 190, 1216, 4, ink);
    line(title, 700, 395, 140 * scale, black, 1200, "middle");
    rect(92, 466, 1216, 4, ink);
    photo(96, 518, 1208, 1000);
    line(subtitle, 700, 1610, 46, black, 1170, "middle");
  } else {
    line(brand, 84, 116, 42, accent);
    line(first, 80, 305, 143 * scale, black);
    line(second, 80, 490, 143 * scale, accent);
    line(subtitle, 84, 590, 40, black);
    photo(80, 664, 1240, 998);
  }
  const mid = layout === 3;
  line(
    price,
    mid ? 700 : 108,
    1778,
    62,
    accent,
    1160,
    mid ? "middle" : "start",
  );
  line(
    cta,
    mid ? 700 : 108,
    1864,
    36,
    black,
    1160,
    mid ? "middle" : "start",
    400,
  );
  line("AI生成", layout === 2 ? 1300 : 1280, 1914, 23, black, 250, "end", 400);
}
