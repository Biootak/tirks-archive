import re
def norm(s):
    s=(s or '').replace('ي','ی').replace('ك','ک').replace('\u200c',' ').replace('ۀ','ه').lower()
    return re.sub(r'\s+',' ',s)
# augment existing topics with variant spellings (only ADD tags)
AUG={
 'gam':r'گام|توان حرکتی',
 'pivot':r'سطح\b(?! ?علمی)(?! ?بالایی)|سطوح|ناحیه|پیوو?ت|pivot|سطح (?:حمایت|مقاومت)|حمایت|مقاومت',
 'timeframe':r'تایم ?فریم|تایم (?:بالا|پایین)|\b(?:m1|m5|m15|m30|h1|h4|d1|w1)\b|روزانه|هفتگی|ماهانه|یک ساعته|چهار ساعته|۴ ساعته|۱۵ دقیقه',
 'candle':r'کندل|اینساید ?بار|پین ?بار|شمع|بار (?:صعودی|نزولی)',
 'trend':r'رنج\b|روند|ترند|trend|صعودی|نزولی',
 'stoploss':r'حد ?ضرر|استاپ|stop ?loss|\bsl\b|\btp\b|تارگت|حد ?سود|ریوارد',
 'risk':r'ریسک|مدیریت سرمایه|حجم معامله|لات\b|lot|مارتینگل|هج\b|سود مرکب|مارجین|کال مارجین|اهرم|لوریج',
 'psych':r'روان ?شناسی|احساسات|ترس\b|طمع|صبور|صبر\b|انضباط|دیسیپلین|ذهن\b|ذهنی|عجله|انتقام',
 'trigger':r'تریگر|نقطه ورود|ورود(?: به معامله)?|پوزیشن|سیگنال|ستاپ|setup|اردر|پندینگ|لیمیت',
 'breakout':r'شکست|بریک|انگلف|engulf',
 'pattern':r'الگو|پترن|سر و شانه|مثلث|کانال|پرچم|کف دوقلو|سقف دوقلو',
 'liquidity':r'\blq\b|نقدینگی|لیکوئیدیتی|liquidity|استاپ ?هانت',
 'atr':r'\batr\b|نوسان',
 'course':r'دوره|آموزش|جلسه|ویدئو|ویدیو|فیلم آموزشی|کلاس|وبینار|لایو',
 'symbol':r'طلا|انس|xau|gold|eur ?usd|gbp ?usd|usd ?jpy|نزدک|داوجونز|dow|nasdaq|بیت ?کوین|btc|نفت|یورو|پوند|ین ژاپن|جفت ?ارز|ارز دیجیتال|اتریوم|eth\b|us30|us100|spx|s&p',
}
NEW=[
 ('session','سشن و پیش‌گشایش',r'سشن|session|پیش ?گشایش|گشایش|لندن|نیویورک|توکیو|سیدنی|اوپن مارکت|ساعت باز شدن'),
 ('tools','اندیکاتور و ابزار',r'اندیکاتور|indicator|متاتریدر|متا تریدر|\bmt ?[45]\b|تریدینگ ?ویو|tradingview|اکسپرت|ربات|کرک|نصب|نرم ?افزار|فایل|ورژن|آپدیت|اسکریپت|simulator|سیمولاتور'),
 ('plan','پلن، بک‌تست و ژورنال',r'بک ?تست|backtest|ژورنال|چک ?لیست|پلن|استراتژی|سیستم معاملاتی|نقشه راه|برنامه معاملاتی|تمرین|دمو'),
 ('news','اخبار و فاندامنتال',r'اخبار|خبر|فاندامنتال|فدرال|fed\b|نرخ بهره|تورم|cpi|nfp|نان ?فارم|بیکاری|تقویم اقتصادی|جنگ|تحریم|اقتصاد|بورس|کریپتو'),
 ('broker','بروکر و حساب',r'بروکر|بروکری|کارگزار|اسپرد|کمیسیون|واریز|برداشت|حساب (?:واقعی|دمو|ریل)|پراپ|prop|فاندد|چالش'),
 ('result','نتیجه و گزارش معامله',r'سود|ضرر|بسته شد|تارگت خورد|استاپ خورد|ریسک فری|سیو سود|پیپ|pip|درصد سود|نتیجه'),
 ('question','پرسش و پاسخ',r'؟|\?|سوال|سئوال|پرسش|میشه (?:بگ|توضیح|راهنمایی)|راهنمایی|چطور|چجوری|چگونه|منظور'),
 ('chart','تحلیل تصویری',None),
 ('general','بحث عمومی ترید',r'ترید|تریدر|بازار|قیمت|معامله|چارت|نمودار|بالانس|وین ?ریت|حساب|پول بک|پولبک|اصلاح|حرکت|فارکس|forex|خرید|فروش|بای\b|سل\b|دلار|سیستم'),   # photo posts with little text
 ('links','لینک و منبع',r'https?://|t\.me/'),
 ('chat','گفت‌وگوی گروه',r'سلام|ممنون|مرسی|سپاس|تشکر|خسته نباشید|عالی|درود|صبح بخیر|شب بخیر|لطف|عزیز|دوستان|تبریک|موفق باشید|👍|🙏|🌹|❤'),
]
CORE=set(AUG)|{'longbar','hiddengap','virgin','knot','shadow','spike','gam','ftc','settlement','drive','persiangulf','session','tools','plan','news','broker'}
PB=r'(?<![\w])'
def B(r): return re.compile(PB+'(?:'+r+')')
AUGC={k:B(v) for k,v in AUG.items()}
NEWC=[(c,l,(re.compile(r) if c in ('question','links') else B(r)) if r else None) for c,l,r in NEW]
def tags(e):
    t=list(e.get('topics') or []); s=norm(e.get('text'))
    for k,rx in AUGC.items():
        if k not in t and rx.search(s): t.append(k)
    for c,l,rx in NEWC:
        if c=='chart':
            if e.get('photos') and len(s)<120 and c not in t: t.append(c)
            continue
        if c in ('links','chat','general'):
            if not t and rx.search(s): t.append(c)
            continue
        if rx.search(s) and c not in t: t.append(c)
    if not t:
        if s: t.append('chat')
        elif e.get('photos'): t.append('chart')
        else: t.append('media' if e.get('media_kind') else 'other')
    return t
EXTRA_LABELS={'general':'بحث عمومی ترید','media':'فایل و رسانه','other':'سایر پیام‌ها'}

TOPICS_VERSION = 2
NEW_LABELS = {c: l for c, l, _ in NEW}
NEW_LABELS.update(EXTRA_LABELS)
LABEL_FIX = {"روانشناسی معامله گر": "روان‌شناسی معامله‌گر", "کندل شناسی": "کندل‌شناسی",
             "تایم فریم": "تایم‌فریم"}
NEW_LAYERS = {
  "practice": {"label": "۵) ابزار، پلن و بازار", "topics": ["session", "tools", "plan", "news", "broker", "result", "symbol"]},
  "community": {"label": "۶) گفت‌وگو و منابع", "topics": ["question", "chart", "general", "chat", "course", "links", "media", "other"]},
}


def retag_all(manifest_objs, shards, searches, shard_size):
    """shards: {name: list}, searches: {name: list}; mutates in place."""
    import collections
    by_idx = {}
    counts = collections.Counter(); co = collections.Counter()
    for name in sorted(shards):
        n = int(re.search(r"(\d+)", name).group(1))
        for i, e in enumerate(shards[name]):
            t = tags(e); e["topics"] = t
            by_idx[n * shard_size + i] = t
            counts.update(t)
            for a in t:
                for b in t:
                    if a < b: co[(a, b)] += 1
    for rows in searches.values():
        for r in rows:
            if r[0] in by_idx: r[5] = ",".join(by_idx[r[0]])
    for M in manifest_objs:
        tg = M.setdefault("topic_graph", {})
        labels = tg.setdefault("labels", {})
        for k, v in list(labels.items()): labels[k] = LABEL_FIX.get(v, v)
        for k, v in NEW_LABELS.items(): labels.setdefault(k, v)
        old = {t["code"]: t for t in M.get("topics", [])}
        M["topics"] = [{"code": c, "label": LABEL_FIX.get(old.get(c, {}).get("label"), old.get(c, {}).get("label")) or labels.get(c, c), "count": counts[c]}
                       for c in list(old) + [c for c in counts if c not in old]]
        layers = tg.setdefault("layers", {})
        layers.pop("meta", None)
        layers.update(NEW_LAYERS)
        rel = tg.setdefault("relations", {})
        for c in counts:
            if c in rel and rel[c]: continue
            pairs = sorted(((v, b if a == c else a) for (a, b), v in co.items() if c in (a, b)), reverse=True)[:4]
            rel[c] = [{"topic": o, "why": "اغلب در همان پیام‌ها آمده‌اند"} for _, o in pairs]
        if "cooccurrence" in tg:
            tg["cooccurrence"] = [{"a": a, "b": b, "count": v} for (a, b), v in co.most_common(60)]
        M["topics_version"] = TOPICS_VERSION
    return counts
