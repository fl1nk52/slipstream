"""Build docs/ru/index.html, docs/en/index.html and the docs/index.html language
redirect from the bilingual template site/index.html. Run after every site edit:
    python3 tools/build_lang.py
"""
import re, pathlib
from bs4 import BeautifulSoup

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'site' / 'index.html'
DOCS = ROOT / 'docs'
URL = 'https://slipstream-overlay.com/'

META = {
    'ru': dict(
        title='SlipStream: оверлей для iRacing, альтернатива RaceLab. Релатив, топливо, споттер',
        kw='оверлей iRacing, iRacing три монитора, iRacing без NVIDIA Surround, оверлей для iRacing, оверлеи iRacing, альтернатива RaceLab, аналог RaceLab, RaceLab, релатив iRacing, таблица iRacing, калькулятор топлива iRacing, топливо iRacing, споттер iRacing, радар iRacing, инпуты iRacing, педали iRacing, оверлей для стрима iRacing, OBS iRacing, Trading Paints, айрейсинг оверлей, SlipStream',
        desc='SlipStream: лёгкий оверлей для iRacing на Windows и альтернатива RaceLab. Таблица, релатив, топливо, '
             'споттер, инпуты, пит-лимитер, ветер, Push-to-Pass, темп, профили раскладок, '
             'чат Twitch, YouTube и VK для стримеров. Один небольшой .exe.',
        og_title='SlipStream: оверлей для iRacing',
        og_desc='Споттер с голосом, карта трассы, своя дельта, приборка на телефоне и подсветка руля. '
                'Таблица в шести стилях, релатив, топливо и новое окно настроек в одном .exe для Windows.',
        locale='ru_RU', alt_locale='en_US'),
    'en': dict(
        title='SlipStream: iRacing overlay, a RaceLab alternative. Relative, fuel, spotter',
        kw='iRacing overlay, iRacing triple screen overlay, iRacing triple monitor without NVIDIA Surround, iRacing overlays, RaceLab alternative, alternative to RaceLab, RaceLab, iRacing relative, iRacing standings, iRacing fuel calculator, iRacing spotter, iRacing radar, iRacing inputs, iRacing input telemetry, iRacing stream overlay, iRacing OBS overlay, Trading Paints, SlipStream',
        desc='SlipStream is a lightweight iRacing overlay for Windows and a RaceLab alternative: standings, relative, fuel '
             'calculator, spotter, inputs, pit limiter, wind, Push-to-Pass, pace, layout profiles '
             'and a Twitch, YouTube and VK stream chat in one small exe.',
        og_title='SlipStream, an overlay for iRacing',
        og_desc='A talking spotter, track map, your own delta, a phone dash and wheel lights. '
                'Standings in six styles, relative, fuel and a new settings window in one Windows exe.',
        locale='en_US', alt_locale='ru_RU'),
}

# Cloudflare Web Analytics: free, no cookies. Paste the site token here (the "token" value of the
# snippet Cloudflare shows) and rebuild. Empty = no counter and no note about it on the pages.
STATS_TOKEN = ''
STATS_NOTE = {'ru': 'Посещения считает Cloudflare Web Analytics, без cookies.',
              'en': 'Visits are counted by Cloudflare Web Analytics, without cookies.'}

def add_stats(soup, lang):
    if not STATS_TOKEN:
        return
    if not re.fullmatch(r'[0-9a-f]{32}', STATS_TOKEN):
        raise SystemExit('STATS_TOKEN must be 32 hex characters')
    p = soup.new_tag('p'); p.string = STATS_NOTE[lang]
    soup.find('footer').append(p)
    soup.body.append(soup.new_tag('script', attrs={
        'defer': '', 'src': 'https://static.cloudflareinsights.com/beacon.min.js',
        'data-cf-beacon': '{"token": "%s"}' % STATS_TOKEN}))

def alternates():
    return (f'<link rel="alternate" hreflang="ru" href="{URL}ru/">\n'
            f'<link rel="alternate" hreflang="en" href="{URL}en/">\n'
            f'<link rel="alternate" hreflang="x-default" href="{URL}">\n')

def build(lang):
    other = 'en' if lang == 'ru' else 'ru'
    m = META[lang]
    html = SRC.read_text(encoding='utf-8')
    soup = BeautifulSoup(html, 'html.parser')
    for el in soup.select(f'[data-{other}]'):
        el.decompose()
    for el in soup.select(f'[data-{lang}]'):
        del el[f'data-{lang}']
    soup.html['lang'] = lang
    soup.title.string = m['title']
    def meta(attr, key, val):
        t = soup.find('meta', attrs={attr: key})
        if t: t['content'] = val
    meta('name', 'description', m['desc'])
    meta('name', 'keywords', m['kw'])
    meta('property', 'og:title', m['og_title'])
    meta('property', 'og:description', m['og_desc'])
    meta('property', 'og:locale', m['locale'])
    meta('property', 'og:locale:alternate', m['alt_locale'])
    meta('property', 'og:url', f'{URL}{lang}/')
    # the file name changes with each new picture: Discord keeps a picture by its address
    meta('property', 'og:image', f'{URL}assets/og-3-{lang}.jpg')
    meta('name', 'twitter:image', f'{URL}assets/og-3-{lang}.jpg')
    soup.find('link', rel='canonical')['href'] = f'{URL}{lang}/'
    # width/height from the real files so the layout does not jump while images load
    from PIL import Image
    for im in soup.find_all('img'):
        src = im.get('src', '').split('?')[0]
        if lang == 'en' and (src.startswith('assets/anim/') or src.startswith('assets/app/')) and not src.endswith('-en.webp'):
            im['src'] = im['src'].replace('.webp', '-en.webp', 1); src = im['src'].split('?')[0]
        f = DOCS / src
        if src and 'width' not in im.attrs and f.is_file():
            w, h = Image.open(f).size
            im['width'], im['height'] = str(w), str(h)
    add_stats(soup, lang)
    out = str(soup)
    # one fixed language: drop the auto-pick, keep the touch check
    out = re.sub(r"var s = null;.*?document\.documentElement\.lang = [^;]*;",
                 f"document.documentElement.lang = '{lang}';", out, flags=re.S)
    out = out.replace('<link href="https://fonts.googleapis.com',
                      alternates() + '<script>window.SS_BASE="../";window.SS_PAGE=true;</script>\n<link href="https://fonts.googleapis.com', 1)
    # assets live one folder up
    out = re.sub(r'(src|href)="(assets|css|js)/', r'\1="../\2/', out)
    (DOCS / lang).mkdir(exist_ok=True)
    (DOCS / lang / 'index.html').write_text(out, encoding='utf-8')

def build_root():
    (DOCS / 'index.html').write_text(f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SlipStream: iRacing overlay | оверлей для iRacing</title>
<meta name="description" content="{META['en']['desc']}">
<link rel="canonical" href="{URL}">
{alternates()}<meta property="og:type" content="website">
<meta property="og:site_name" content="SlipStream">
<meta property="og:url" content="{URL}">
<meta property="og:title" content="{META['en']['og_title']}">
<meta property="og:description" content="{META['en']['og_desc']}">
<meta property="og:image" content="{URL}assets/og-3-en.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{URL}assets/og-3-en.jpg">
<meta name="theme-color" content="#000000">
<link rel="icon" href="assets/logo.svg" type="image/svg+xml">
<script>
  (function () {{
    var s = null; try {{ s = localStorage.getItem('ss-lang'); }} catch (e) {{}}
    var langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']);
    var first = String(langs[0] || 'en').toLowerCase().split('-')[0];
    var cis = ['ru', 'uk', 'be', 'kk', 'ky', 'uz', 'tg', 'tk', 'az', 'hy', 'ka', 'mo'];
    var l = (s === 'ru' || s === 'en') ? s : (cis.indexOf(first) >= 0 ? 'ru' : 'en');
    location.replace(l + '/' + location.hash);
  }})();
</script>
<style>body{{background:#000;color:#bbb;font:16px/1.6 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0}}a{{color:#fff;margin:0 12px}}</style>
</head>
<body>
<p><a href="ru/" hreflang="ru">Русский</a> <a href="en/" hreflang="en">English</a></p>
</body>
</html>
''', encoding='utf-8')

def build_sitemap():
    import datetime
    d = datetime.date.today().isoformat()
    alt = ''.join(f'\n    <xhtml:link rel="alternate" hreflang="{h}" href="{URL}{p}"/>'
                  for h, p in (('ru', 'ru/'), ('en', 'en/'), ('x-default', '')))
    urls = ''.join(f'\n  <url>\n    <loc>{URL}{p}</loc>\n    <lastmod>{d}</lastmod>{alt}\n  </url>'
                   for p in ('ru/', 'en/'))
    # the voice booth (docs/voice) is not built here: its languages are taken from its own page
    v = re.findall(r'hreflang="([^"]+)" href="([^"]+/voice/[^"]*)"', (DOCS / 'voice' / 'index.html').read_text(encoding='utf-8'))
    urls += (f'\n  <url>\n    <loc>{URL}voice/</loc>\n    <lastmod>{d}</lastmod>'
             + ''.join(f'\n    <xhtml:link rel="alternate" hreflang="{h}" href="{u}"/>' for h, u in v) + '\n  </url>')
    (DOCS / 'sitemap.xml').write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        f'xmlns:xhtml="http://www.w3.org/1999/xhtml">{urls}\n</urlset>\n', encoding='utf-8')

for l in ('ru', 'en'):
    build(l)
build_root()
build_sitemap()
print('ok')
