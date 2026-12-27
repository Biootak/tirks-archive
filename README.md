# آرشیو تیرکس

سایت زنده: https://npr-th3-archive.pages.dev/

آرشیو کامل و جست‌وجوپذیر گروه‌های تلگرام «بازگشت پدرخوانده»، «سوالات پدرخوانده» و «سوالات دوره ۹۸»:
همه پیام‌ها و عکس‌ها با نام نویسنده، تاریخ و لینک مستقیم تلگرام، روی Cloudflare Pages.

- طراحی سایت: `site-src/` (`index.html` + `styles.css` + `theme-2026.css` + `app.js` + `features.js` + `fx.js` + `sw.js` + `fonts/`) — نسخه ۲۰۲۶ «Aurum Depth» با صحنه سه‌بعدی
- ساخت سایت از داده: `build_site.py`
- رندر مسیر یادگیری در HTML: `learn_path.py` (در `deploy_frontend.py` و پیش‌نمایش محلی استفاده می‌شود)
- انتشار: `deploy_token.py` (توکن Cloudflare از stdin، هرگز در کد نیست) و `deploy_frontend.py` (دیپلوی خودکار فرانت‌اند از GitHub Actions)
- بریف طراحی و ساختار داده: `DESIGN-BRIEF-fa.md`
- نمونه داده واقعی: `sample/`

داده کامل (پیام‌ها و عکس‌ها) در این مخزن نیست؛ روی سرور نگه‌داری و هنگام ساخت به سایت اضافه می‌شود.
