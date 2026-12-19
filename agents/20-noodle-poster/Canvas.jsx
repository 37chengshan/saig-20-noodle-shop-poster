import { useTaskProgress } from '../../src/TaskProgress'
import React, { useState, useEffect, useMemo } from "react";
import { artworkGroups as designs, socialPosts as posts } from "./artwork";
import { normalize as normalizePoster } from "./tools";
import { download, post } from "../../src/common";
import "./poster.css";
import { compose, PosterOptions } from "./Layout";

const LOCAL_BANNED_RE =
  /最正宗|全网最|第一(?!步|次|天|页|条|项|批|版|章|节|部分|时间|视觉|个|层|阶段|轮|行|列|张|份|年|月|周|届|号|种|类|碗|口|单|位|眼|问|句|封|回|锅)|顶级|保健|养胃|\u6696\u80c3|\u79d8\u5364|秘制|包治|治愈|返现|刷好评|百分百保证/g;

export function scanLocalBanned(text) {
  const norm = String(text || "")
    .normalize("NFKC")
    .replace(/[\s\u200b-\u200f\ufeff]/gu, "");
  return [...new Set(norm.match(LOCAL_BANNED_RE) || [])];
}

export function resolvePosterViewState(c = {}, pick = 0) {
  const norm = normalizePoster(c, c);
  const social = pick >= 3;
  const menu = pick === 2;
  const a = social ? posts[pick - 3] : designs[pick];
  const livePosts = posts.map(
    (p, idx) =>
      norm.posts?.[idx] ??
      (Array.isArray(c.posts) ? c.posts[idx] : undefined) ??
      p.caption,
  );
  const posterHeadline =
    (typeof c[a?.id] === "string" && c[a.id].trim()) ||
    norm.title ||
    designs[0].title;
  const activeTitle = social
    ? livePosts[pick - 3]
    : pick === 0
      ? posterHeadline
      : (typeof c[a.id] === "string" && c[a.id].trim()) ||
        (pick === 1 && norm.title ? norm.title : a.title);
  const subtitle =
    norm.subtitle ||
    (menu
      ? "6 款招牌拌面与卤味小食 · 门店当日明码实价"
      : "手工碱面 · 现炒淡水鱼籽五花肉酱 · 黄瓜丝 · 焯豆芽");
  const price =
    norm.price || "招牌 18 元/份 · 双倍鱼籽 24 元/份 · 素面 14 元/份";
  const size =
    norm.size ||
    (social
      ? "1242 × 1656 px"
      : menu
        ? "A3 · 297 × 420 mm"
        : "A2 · 420 × 594 mm");
  const style = norm.style || "纯白底配炸酱红 · 老汉口街坊烟火气";
  const tags = norm.tags?.length
    ? norm.tags
    : ["现炒淡水鱼籽酱", "手工碱面 180g", "可嘱咐煮软免辣"];
  const items = norm.items?.length ? norm.items : [];
  const cta = norm.cta || "到店堂食现点 · 桌贴扫码点单 · 外带面酱分装";
  return {
    norm,
    social,
    menu,
    a,
    livePosts,
    posterHeadline,
    activeTitle,
    subtitle,
    price,
    size,
    style,
    tags,
    items,
    cta,
  };
}

// 统一 A3 印刷菜单 SVG 真源：招牌鱼籽炸酱面 18 元 & 老卤牛肉 22 元（零“秘制”字样）
function normalizeMenuSvgTruth(doc) {
  const nodes = [...doc.querySelectorAll("text")];
  nodes.forEach((el, idx) => {
    const t = (el.textContent || "").trim();
    if (t === "鱼籽 / 粗面 / 秘制拌酱") {
      el.textContent = "现炒鱼籽肉酱 / 手工碱面 / 黄瓜丝";
    } else if (t === "卤牛肉 / 青菜 / 粗面") {
      el.textContent = "老卤牛肉 / 现磨芝麻酱 / 手工碱面";
      if (nodes[idx + 1]?.textContent?.trim() === "24") {
        nodes[idx + 1].textContent = "22";
      }
    }
    if (t === "招牌鱼籽炸酱面") {
      for (let k = idx + 1; k <= Math.min(nodes.length - 1, idx + 3); k++) {
        if (nodes[k].textContent.trim() === "22") {
          nodes[k].textContent = "18";
          break;
        }
      }
    }
  });
}

async function prepress(svg, menu) {
  const { jsPDF } = await import("jspdf");
  const [w, h] = menu ? [297, 420] : [420, 594],
    mm = (n) => Math.round((n * 300) / 25.4);
  const sheet = document.createElement("canvas"),
    g = sheet.getContext("2d");
  sheet.width = mm(w + 6);
  sheet.height = mm(h + 6);
  const img = new Image();
  img.src = svg;
  await img.decode();
  const x = mm(3),
    y = x,
    W = mm(w),
    H = mm(h);
  g.drawImage(img, x, y, W, H);
  // 四边 3mm 出血像素延展
  g.drawImage(sheet, x, y, 1, H, 0, y, x, H);
  g.drawImage(sheet, x + W - 1, y, 1, H, x + W, y, x + 1, H);
  g.drawImage(sheet, 0, y, sheet.width, 1, 0, 0, sheet.width, y);
  g.drawImage(
    sheet,
    0,
    y + H - 1,
    sheet.width,
    1,
    0,
    y + H,
    sheet.width,
    y + 1,
  );
  const doc = new jsPDF({ unit: "mm", format: [w + 18, h + 18] });
  doc.setProperties({
    title: "陶仙居 · 300DPI 印刷成品稿",
    subject: "GB 45438-2025 AIGC Explicit & Implicit Dual Label",
    keywords: "AI生成, 300dpi, 3mm-bleed",
  });
  doc.addImage(sheet.toDataURL("image/jpeg", 0.98), "JPEG", 6, 6, w + 6, h + 6);
  doc.setLineWidth(0.12);
  for (const a of [9, w + 9])
    for (const b of [9, h + 9]) {
      const dx = a === 9 ? -1 : 1,
        dy = b === 9 ? -1 : 1;
      doc.line(a + 4 * dx, b, a + 8 * dx, b);
      doc.line(a, b + 4 * dy, a, b + 8 * dy);
    }
  download(
    "陶仙居-" + (menu ? "A3菜单-18元" : "A2海报-300DPI") + ".pdf",
    doc.output("blob"),
  );
}

export default function NoodlePosterCanvas({
  c = {},
  change,
  standalone = false,
  busy: writing = false,
}) {
  const pick =
    Number.isInteger(c.posterPick) && c.posterPick >= 0 && c.posterPick < 9
      ? c.posterPick
      : 0;
  const [scene, setScene] = useState("raw"),
    [showGuides, setShowGuides] = useState(false),
    [url, show] = useState(""),
    [msg, note] = useState(""),
    [ready, ok] = useState(false),
    [busy, work] = useState(false),
    [hits, setHits] = useState([]);

  const view = useMemo(() => resolvePosterViewState(c, pick), [c, pick]);
  const { norm, social, menu, a, livePosts, style, tags, items, cta } = view;
  const title = social
    ? (c.posts?.[pick - 3] ?? view.activeTitle)
    : menu
      ? (c.menu ?? a.title)
      : (c.title ?? "一碗鱼籽，满口鲜香");
  const subtitle = c.subtitle ?? "手工碱面 · 现炒鱼籽肉酱",
    price = c.price ?? "招牌鱼籽炸酱面 18 元 / 份";

  const auditText = useMemo(
    () =>
      [
        title,
        subtitle,
        price,
        style,
        cta,
        ...tags,
        ...items,
        ...(norm.posts || []),
      ]
        .filter(Boolean)
        .join(" "),
    [title, subtitle, price, style, cta, tags, items, norm.posts],
  );

  // 实时广告法违禁词拦截扫描（本地确定性规则 + 服务端 /api/hub/check 双保险，全字段覆盖）
  useEffect(() => {
    let live = true;
    const localHits = scanLocalBanned(auditText);
    setHits(localHits);
    if (c.started && auditText.trim()) {
      post("/api/hub/check", { text: auditText })
        .then((res) => {
          if (live) setHits([...new Set([...localHits, ...(res.hits || [])])]);
        })
        .catch(() => {});
    }
    return () => {
      live = false;
    };
  }, [auditText, c.started]);

  // 实时将主标题、副标题、价格与工艺卖点重绘到矢量印刷 SVG 与印前稿上
  useEffect(() => {
    let stale = false,
      blob;
    note("");
    ok(false);
    show("");
    if (!c.started) return;
    if (!social)
      fetch(a.svg)
        .then((r) => r.text())
        .then((text) => {
          if (stale) return;
          const doc = new DOMParser().parseFromString(text, "image/svg+xml"),
            lines = doc.querySelectorAll("text");
          if (!lines.length) throw Error();
          if (menu) {
            if (!c.menu) normalizeMenuSvgTruth(doc);
            lines[0].textContent = title;
          } else compose(doc, c, { title, subtitle, price, cta });
          ok(
            doc.documentElement.hasAttribute("data-aigc") &&
              doc.documentElement.textContent.includes("AI生成"),
          );
          blob = URL.createObjectURL(
            new Blob([new XMLSerializer().serializeToString(doc)], {
              type: "image/svg+xml",
            }),
          );
          show(blob);
        })
        .catch(() => {
          if (!stale) note("请重新加载海报源文件");
        });
    else ok(true);
    return () => {
      stale = true;
      if (blob) URL.revokeObjectURL(blob);
    };
  }, [
    a,
    title,
    subtitle,
    price,
    cta,
    social,
    menu,
    pick,
    c.layout,
    c.accent,
    c.scale,
    c.started,
  ]);

  const [startTask,progress]=useTaskProgress();
  const blockedByLaw = hits.length > 0 || !title.trim();

  async function save() {
    if (blockedByLaw || busy) return;
    const advance=startTask('检查文案',social?'复制图文':'制作印稿');
    work(true);
    try {
      const checkRes = await post("/api/hub/check", { text: auditText }).catch(
        () => {
          throw Error("文案检查暂不可用，请重试");
        },
      );
      const mergedHits = [
        ...new Set([...scanLocalBanned(auditText), ...(checkRes.hits || [])]),
      ];
      if (mergedHits.length) {
        setHits(mergedHits);
        throw Error(
          "广告法合规检查未通过：请先修改「" + mergedHits.join("、") + "」",
        );
      }
      advance();
      if (social) {
        await navigator.clipboard.writeText(title);
        note("✓ 小红书正文与标签已复制");
      } else {
        note("正在合成 300DPI 出血与裁切线…");
        await prepress(url, menu);
        note("✓ 300DPI 印刷 PDF 已导出");
      }
      advance();
    } catch (e) {
      advance(e.message);note(e.message);
    } finally {
      work(false);
    }
  }

  const controls = (
    <PosterOptions c={c} change={change} busy={busy || writing} />
  );
  if (!c.started)
    return (
      <div className="txj20-desk artboard">
        {standalone && controls}
        <div className="noodle-empty">
          <svg
            width="84"
            height="108"
            viewBox="0 0 84 108"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <rect x="6" y="4" width="72" height="100" rx="6" />
            <path d="M16 20h39M16 28h22M16 85l19-22 11 11 9-8 13 16" />
            <circle cx="56" cy="50" r="6" />
          </svg>
          <small>{writing ? "正在设计…" : "选择排版，或说说想做的海报"}</small>
        </div>
      </div>
    );
  return (
    <div className="txj20-desk artboard">
      {standalone && controls}
      {progress}
      <div className="noodle-top">
        <select
          aria-label="物料类型"
          value={pick}
          onChange={(e) => change({ posterPick: Number(e.target.value) })}
        >
          <option value="0">主海报 · A2</option>
          <option value="1">街坊海报 · A2</option>
          <option value="2">门店菜单 · A3</option>
          {posts.map((p, i) => (
            <option key={p.id} value={3 + i}>
              {p.title}
            </option>
          ))}
        </select>
        <select
          aria-label="实景预览"
          value={scene}
          onChange={(e) => setScene(e.target.value)}
        >
          <option value="raw">原稿</option>
          <option value="lightbox">门店灯箱</option>
          <option value="standee">桌面立牌</option>
        </select>
        {!social && (
          <button
            aria-pressed={showGuides}
            onClick={() => setShowGuides(!showGuides)}
          >
            {showGuides ? "隐藏裁切线" : "裁切线"}
          </button>
        )}
      </div>
      <div
        className={"txj20-stage scene-" + scene}
        data-patch-key="title headline mainTitle subtitle subhead price priceText size format style tags highlights items dishes cta posts socialPosts"
      >
        {url || social ? (
          <div
            key={pick + scene + c.layout}
            className={"txj20-frame is-" + scene}
          >
            <img src={social ? a.image : url} alt={title} />
            {!social && showGuides && scene === "raw" && (
              <>
                <div className="txj20-bleed-overlay" />
                <div className="txj20-safe-overlay" />
              </>
            )}
          </div>
        ) : (
          <span>{msg || "正在排版…"}</span>
        )}
      </div>
      {social && (
        <textarea
          className="txj20-textarea"
          aria-label="图文正文"
          value={title}
          onChange={(e) =>
            change({
              posts: livePosts.map((v, i) =>
                i === pick - 3 ? e.target.value : v,
              ),
            })
          }
        />
      )}
      {menu && (
        <input
          className="txj20-input"
          aria-label="菜单标题"
          value={title}
          onChange={(e) => change({ menu: e.target.value })}
        />
      )}
      {(blockedByLaw || msg || writing) && (
        <div className="noodle-status" role="status">
          {writing
            ? "正在改稿…"
            : hits.length
              ? "请修改：" + hits.join("、")
              : !title.trim()
                ? "请填写标题"
                : msg}
        </div>
      )}
      <div className="noodle-tools">
        <button
          className="txj20-btn-brand"
          disabled={blockedByLaw || busy || writing || !ready}
          onClick={save}
        >
          {busy ? "处理中…" : social ? "复制正文" : "导出印刷 PDF"}
        </button>
        {!social && (
          <button
            disabled={!ready || blockedByLaw || writing}
            onClick={async () => {
              try {
                const result = await post("/api/hub/check", {
                  text: auditText,
                });
                if (result.hits?.length) {
                  setHits(result.hits);
                  return;
                }
                download(
                  "陶仙居-" + a.id + ".svg",
                  await (await fetch(url)).blob(),
                );
              } catch {
                note("下载未完成，请重试");
              }
            }}
          >
            下载原稿
          </button>
        )}
        {social && (
          <a href={a.png} download>
            配图 ↓
          </a>
        )}
        <a href="/exports/ai-labels.json" download>
          标识清单
        </a>
      </div>
    </div>
  );
}
