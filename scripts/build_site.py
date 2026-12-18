"""Generate the shared navigation and content cards from local JSON data."""
from pathlib import Path
from datetime import date
from html import escape
from urllib.parse import quote
import base64
import json
import os
import re

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://melodiaol.github.io/'
NAVIGATION = [
    ('about', '生存 Buff'), ('skills', '技術專長'), ('testing', '研究與實測'),
    ('featured-projects', 'Personal Projects'), ('digital-garden', 'Digital Journal'),
    ('research', 'Psychology & Thoughts'), ('contact', 'Say Hi'),
]
ARROW = '<svg class="ui-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7M7 7h10v10"/></svg>'

def esc(value):
    return escape(str(value), quote=True)

def collection(name):
    items = json.loads((ROOT / 'content' / f'{name}.json').read_text())
    for item in items:
        date.fromisoformat(item['date'])
    return sorted(items, key=lambda item: item['date'], reverse=True)

def replace_region(text, name, content):
    start = f'<!-- BEGIN {name} -->'
    end = f'<!-- END {name} -->'
    assert text.count(start) == text.count(end) == 1, name
    first = text.index(start) + len(start)
    last = text.index(end, first)
    return text[:first] + '\n' + content + '\n' + text[last:]

def relative(path, page):
    return Path(os.path.relpath(ROOT / path, page.parent)).as_posix()

def display_date(item):
    return esc(item['date'].replace('-', '.'))

def time(item):
    return f'<time datetime="{esc(item["date"])}">{display_date(item)}</time>'

def thought(item):
    return f'''<article class="card thought-card" data-tone="{esc(item.get('tone', 'violet'))}">
<p class="thought-date">{time(item)}</p>
<h3>{esc(item['title'])}</h3><p>{esc(item['text'])}</p><span class="thought-tag">{esc(item['tag'])}</span>
</article>'''

def image_tag(item, image_class=''):
    image = esc(item['image'])
    attrs = ''
    if item.get('srcset'):
        attrs += f' srcset="{esc(item["srcset"])}" sizes="(max-width:620px) 300px, 345px"'
    if item.get('preview'):
        encoded = base64.b64encode((ROOT / item['preview']).read_bytes()).decode()
        attrs += f' style="--placeholder:url(data:image/jpeg;base64,{encoded})"'
    if image_class:
        attrs += f' class="{esc(image_class)}"'
    return f'<img src="{image}"{attrs} alt="" width="400" height="200" loading="lazy" decoding="async" onerror="fallbackSiteImage(this)">'

def filter_select(key, label, options):
    fields = ''.join(f'<option value="{esc(option)}">{esc(option)}</option>' for option in options)
    return f'<label>{esc(label)} <select data-filter="{key}"><option value="">全部</option>{fields}</select></label>'

def journal_section(items):
    filters = filter_select('category', '筆記分類', sorted({item['category'] for item in items}))
    cards = []
    for item in items:
        cards.append(f'''<article class="card journal-card" data-entry data-category="{esc(item['category'])}">
{image_tag(item)}
<div><p class="eyebrow">{time(item)} · {esc(item['category'])}</p><h3><a href="{esc(item['href'])}" data-preview-link>{esc(item['title'])}</a></h3></div></article>''')
    return f'''<div class="catalog" data-catalog>
<div class="catalog-toolbar">{filters}<span class="catalog-count" data-count role="status">{len(items)} 則筆記</span></div>
<div class="journal-rail" tabindex="0" role="region" aria-label="所有筆記，可左右滑動">{''.join(cards)}</div>
<p class="catalog-empty" data-empty hidden>此分類目前沒有筆記。</p>
</div>'''

def metric(value, label, live=False):
    attrs = ' aria-live="polite"' if live else ''
    value_attrs = ' data-benchmark-value' if live else ''
    label_attrs = ' data-benchmark-label' if live else ''
    return f'<div class="metric"{attrs}><strong{value_attrs}>{esc(value)}</strong><span{label_attrs}>{esc(label)}</span></div>'

def home_report(item):
    comparison = item.get('comparison', [])
    options = ''
    metrics = ''.join(metric(m['value'], m['label']) for m in item.get('metrics', [])[:1 if comparison else 2])
    if comparison:
        selected = item.get('selected_comparison', 0)
        options = '<div class="segments" role="group" aria-label="測試條件">' + ''.join(
            f'<button type="button" data-bench="{index}" data-value="{esc(c["value"])}" data-description="{esc(c["description"])}" aria-pressed="{str(index == selected).lower()}">{esc(c["label"])}</button>'
            for index,c in enumerate(comparison)) + '</div>'
        metrics += metric(comparison[selected]['value'], comparison[selected]['description'], True)
    related = item.get('related')
    related_link = f'<a class="report-related" href="{esc(related["href"])}" data-preview-link>相關報告：{esc(related["title"])} {ARROW}</a>' if related else ''
    summary = item.get('description', item['summary']) if metrics else item['summary']
    highlights = item.get('highlights', [])[:4]
    points = ''.join(f'<li><strong>{esc(point["label"])}</strong><span>{esc(point["description"])}</span></li>' for point in highlights)
    results = f'<div class="report-results">{options}<div class="metrics">{metrics}</div></div>' if metrics else ''
    if points and not metrics:
        results = f'<ul class="report-highlights" aria-label="閱讀重點">{points}</ul>'

    action = '查看完整報告與證據' if metrics else '查看完整報告'
    return f'''<article class="card research-card" data-enter>
<div class="report-header"><p class="kicker">{esc(item['topic'])} · {time(item)}</p><span class="report-platform">{esc(item['platform'])}</span></div>
<h3>{esc(item['title'])}</h3><p class="report-summary">{esc(summary)}</p>
{results}
<div class="report-footer"><a class="report-action" href="{esc(item['href'])}" data-preview-link>{action} {ARROW}</a>
{related_link}</div>
</article>'''


def home_reports(items):
    return '\n'.join(home_report(item) for item in items) if items else '<p>研究報告籌備中。</p>'

def home_report_count(items):
    return f'<span class="research-count">共 {len(items)} 份研究報告</span>'

def reports_index(items, page):
    filters = (
        filter_select('topic', '研究主題', sorted({item['topic'] for item in items})) +
        filter_select('date', '測試日期', sorted({item['date'] for item in items}, reverse=True)) +
        filter_select('platform', '測試平台', sorted({item['platform'] for item in items}))
    )
    cards = []
    for item in items:
        cards.append(f'''<article class="card" data-entry data-topic="{esc(item['topic'])}" data-date="{esc(item['date'])}" data-platform="{esc(item['platform'])}">
<p class="meta">{time(item)} · {esc(item['topic'])} · {esc(item['platform'])}</p>
<h2><a href="{esc(relative(item['href'],page))}" data-preview-link>{esc(item['title'])}</a></h2><p>{esc(item['summary'])}</p>
</article>''')
    return f'''<div class="catalog" data-catalog><div class="catalog-toolbar">{filters}<span class="catalog-count" data-count role="status">{len(items)} 份報告</span></div>
<div class="report-list">{''.join(cards)}</div><p class="catalog-empty" data-empty hidden>沒有符合條件的研究報告。</p></div>'''

def projects_section(items):
    if not items:
        return f'<article class="card project-card" data-enter><h3>個人專案籌備中</h3><p>從想法到實作，探索軟體開發與系統整合。</p><a href="#testing">前往研究與實測 {ARROW}</a></article>'
    cards = []
    for item in items:
        cover = image_tag(item, 'project-cover') if item.get('image') else ''
        tags = ''.join(f'<li>{esc(tag)}</li>' for tag in item.get('tags', []))
        link = f'<a href="{esc(item["href"])}">查看專案 {ARROW}</a>' if item.get('href') else ''
        result = f'<p class="project-result">{esc(item["result"])}</p>' if item.get('result') else ''
        cards.append(f'''<article class="card project-card" data-enter>{cover}<h3>{esc(item["title"])}</h3>
<p>{esc(item["description"])}</p>{result}<ul class="tags" aria-label="使用技術">{tags}</ul>{link}</article>''')
    return '<div class="grid project-grid">'+''.join(cards)+'</div>'

def navigation(page):
    prefix = '' if page == ROOT / 'index.html' else relative('index.html',page)
    attrs = '' if not prefix else ' data-preview-link'
    return ''.join(f'<a href="{esc(prefix)}#{anchor}"{attrs}>{esc(label)}</a>' for anchor,label in NAVIGATION)

def canonical(page):
    name = page.relative_to(ROOT).as_posix()
    if name.endswith('index.html'):
        name = name.removesuffix('index.html')
    return SITE + quote(name, safe='/')

def metadata(page, text, journals, reports):
    title_match = re.search(r'<title>(.*?)</title>', text, re.S)
    title = title_match[1] if title_match else 'Melodia.L'
    from html import unescape
    title = unescape(title)
    default_image = 'assets/img/site/home-background-1920.jpg'
    path = page.relative_to(ROOT).as_posix()
    description = '悠揚 Melodia.L 的個人網站，分享技術專長、研究實測、個人專案、學習筆記與生活反思。'
    image = default_image
    if path == 'reports/index.html':
        description = '研究與實測報告索引，包含實測數據、方法、比較基準與重現資料。'
        image = 'assets/img/site/research-city-2280.jpg'
    for item in journals:
        if item['href'] == path:
            description = f'{item["title"]}，Melodia.L 的{item["category"]}。'
            image = item['image']
            if item.get('srcset'):
                image = item['srcset'].split(',')[-1].strip().split()[0]
    for item in reports:
        if item['href'] == path:
            description = item['summary']
            image = 'assets/img/site/research-city-2280.jpg'
    url = canonical(page)
    favicon = relative('assets/img/favicon.svg',page)
    return '\n'.join([
        f'<meta name="description" content="{esc(description)}">',
        f'<link rel="canonical" href="{esc(url)}">',
        f'<link rel="icon" type="image/png" sizes="64x64" href="{esc(relative("assets/img/favicon.png", page))}?v=wolf-purple-1">',
        f'<link rel="icon" type="image/svg+xml" href="{esc(favicon)}?v=wolf-purple-1">',
        '<meta property="og:type" content="website">',
        f'<meta property="og:title" content="{esc(title)}">',
        f'<meta property="og:description" content="{esc(description)}">',
        f'<meta property="og:url" content="{esc(url)}">',
        f'<meta property="og:image" content="{esc(SITE+quote(image,safe="/"))}">',
        '<meta property="og:locale" content="zh_TW">',
        '<meta name="twitter:card" content="summary_large_image">',
    ])

def main():
    thoughts, journals, reports, projects = map(collection, ('thoughts','journal','reports','projects'))
    pages = sorted(ROOT.rglob('*.html'))
    for page in pages:
        if '.git' in page.parts:
            continue
        text = page.read_text()
        if '<!-- BEGIN NAVIGATION -->' not in text:
            nav = re.search(r'(<nav[^>]*id="site-nav"[^>]*>)(.*?)(<div class="switch")', text, re.S)
            if nav:
                text = text[:nav.start(2)] + '<!-- BEGIN NAVIGATION -->\n<!-- END NAVIGATION -->\n' + text[nav.end(2):]
        if '<!-- BEGIN NAVIGATION -->' in text:
            text = replace_region(text, 'NAVIGATION', navigation(page))
        if '<!-- BEGIN META -->' not in text and '</head>' in text:
            text = text.replace('</head>', '<!-- BEGIN META -->\n<!-- END META -->\n</head>',1)
        if '<!-- BEGIN META -->' in text:
            text = replace_region(text, 'META', metadata(page,text,journals,reports))
        if page == ROOT / 'index.html':
            for name,content in (
                ('HOME_REPORT_COUNT', home_report_count(reports)), ('HOME_REPORTS', home_reports(reports)),
                ('JOURNAL', journal_section(journals)), ('PROJECTS', projects_section(projects)),
                ('THOUGHT_PREVIEW', '\n'.join(map(thought,thoughts[:2]))),
                ('THOUGHT_LIBRARY', '\n'.join(map(thought,thoughts))),
            ):
                text = replace_region(text,name,content)
        elif page == ROOT / 'reports/index.html':
            text = replace_region(text,'REPORT_INDEX',reports_index(reports,page))
        page.write_text(text)
    urls = '\n'.join(f'  <url><loc>{esc(canonical(p))}</loc></url>' for p in pages if '.git' not in p.parts)
    (ROOT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls+'\n</urlset>\n')
    (ROOT/'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {SITE}sitemap.xml\n')
    print(f'Generated {len(thoughts)} thoughts, {len(journals)} notes, {len(reports)} reports and {len(projects)} projects.')

if __name__ == '__main__':
    main()
