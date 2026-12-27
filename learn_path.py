"""Server-side render of the TRex learning path into index.html.

Same markup fx.js renders client-side. Pre-rendering it into the HTML
means the hero never grows after load: no layout shift, no flicker.
"""
import html
import re

LABEL_FIX = {
    "روانشناسی معامله گر": "روان‌شناسی معامله‌گر",
    "کندل شناسی": "کندل‌شناسی",
    "تایم فریم": "تایم‌فریم",
}
MARKER = "<!--LEARN_PATH-->"
_FA = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")


def _fa(n: int) -> str:
    return f"{int(n):,}".translate(_FA).replace(",", "٬")


def _esc(s) -> str:
    return html.escape(str(s or ""), quote=True)


def render(lite: dict) -> str:
    graph = lite.get("topic_graph") or {}
    layers = graph.get("layers") or {}
    labels = graph.get("labels") or {}
    counts = {t.get("code"): t.get("count", 0) for t in (lite.get("topics") or [])}
    order = [k for k in layers if (layers[k].get("topics") or [])]
    if not order:
        return ""
    parts = ['<p class="lp-title">مسیر یادگیری تیرکس</p><ol class="lp-steps">']
    for i, k in enumerate(order):
        layer = layers[k]
        title = re.sub(r"^[\d۰-۹]+\)\s*", "", str(layer.get("label") or k))
        chips = []
        for t in (layer.get("topics") or []):
            if not counts.get(t):
                continue
            label = LABEL_FIX.get(labels.get(t) or t, labels.get(t) or t)
            chips.append(
                f'<button type="button" class="lp-chip" data-topic="{_esc(t)}" '
                f'data-label="{_esc(label)}">{_esc(label)}<small>{_fa(counts[t])}</small></button>'
            )
            if len(chips) >= 4:
                break
        parts.append(
            f'<li class="lp-step"><span class="lp-num">{_fa(i + 1)}</span>'
            f'<div class="lp-body"><b>{_esc(title)}</b>'
            f'<div class="lp-chips">{"".join(chips)}</div></div></li>'
        )
    parts.append("</ol>")
    return "".join(parts)


def inject(html_text: str, lite: dict) -> str:
    if MARKER not in html_text:
        return html_text
    return html_text.replace(MARKER, render(lite), 1)
