from pathlib import Path
import json, html, re
from datetime import date, datetime
ROOT=Path(__file__).resolve().parent.parent
D=json.loads((ROOT/'data/content.json').read_text(encoding='utf-8'))
C=json.loads((ROOT/'data/copy.json').read_text(encoding='utf-8'))
R=json.loads((ROOT/'data/research.json').read_text(encoding='utf-8'))
CV=json.loads((ROOT/'data/cv.json').read_text(encoding='utf-8'))
SCHOLAR=CV['google_scholar_url']
RESEARCHGATE=CV['researchgate_url']
ENGLISH_NAME=f"Takaya Nakashima, {CV['honorific_suffix']}"
UPDATED=date.fromisoformat(CV['updated_iso'])
ASSET_VERSION='20261229a'
LINKEDIN='https://www.linkedin.com/in/%E8%AA%89%E4%B9%9F-%E4%B8%AD%E5%B3%B6-a26263443/'
esc=lambda s:html.escape(str(s),quote=True)
def text_lang(text):
 return 'ja' if re.search(r'[\u3040-\u30ff\u3400-\u9fff]', text) else 'en'
def role_description(text, lang):
 if lang != 'ja':
  return esc(text)
 # Allow line breaks between phrases, and within them when space is limited.
 return ''.join(f'<span>{esc(phrase)}</span>' for phrase in re.split(r'(?<=[、。])',text) if phrase)
def icon(name):
 paths = {
  "external": "M5 15 15 5M5 5h10v10",
  "down": "M10 2v15m-6-6 6 6 6-6",
  "globe": "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M2 10h16M10 2c-4.6 4-4.6 12 0 16 4.6-4 4.6-12 0-16Z",
  "chevron": "m5 8 5 5 5-5",
  "up": "M10 18V3m-6 6 6-6 6 6"
 }
 return (f'<svg class="icon {name}" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" '
         f'stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" aria-hidden="true" focusable="false"><path d="{paths[name]}"/></svg>')
def link(url,label,cls='text-link'):
 return f'<a class="{cls}" href="{esc(url)}" target="_blank" rel="noopener noreferrer">{label}{icon("external")}</a>'
def section_head(n,label,title,intro='',extra=''):
 eyebrow = '' if text_lang(title)=="en" else f'<span class="eyebrow" lang="en">{esc(label.title())}</span>'
 lead = f'<p class="section-intro">{esc(intro)}</p>' if intro else ''
 return (f'<div class="section-head" data-reveal><div class="section-heading">'
         f'<div class="section-rail" aria-hidden="true"><span class="section-number">{n}</span>{eyebrow}</div>'
         f'<h2>{esc(title)}</h2></div>{lead}{extra}</div>')
def record(x,lang,kind='talk'):
 meta=esc(x['meta']).replace(' ／ ',' · ').replace('／ ',' · ')
 tag=esc(x['tag']);title=esc(x['title']);date=esc(x['date'])
 if x.get('href'): title=f'<a href="{esc(x["href"])}" target="_blank" rel="noopener noreferrer">{title}{icon("external")}</a>'
 desc=f'<p>{esc(x["description"])}</p>' if x.get('description') else ''
 if kind == 'talk':
  when = x['date'].replace('.', '-')
  return (
   f'<li class="talk-entry"><div class="talk-byline"><time datetime="{esc(when)}">{date}</time><span>{tag}</span></div>'
   f'<h4 lang="{text_lang(x["title"])}">{title}</h4><p class="talk-event">{meta}</p>{desc}</li>'
  )
 return f'<li class="record {"upcoming" if x.get("upcoming") else ""}"><div class="record-date"><span>{date}</span><small>{tag}</small></div><div class="record-body"><h3 lang="{text_lang(x["title"])}">{title}</h3><p class="record-meta">{meta}</p>{desc}</div></li>'
def talk_archive(talks, lang):
 groups = {}
 for item in sorted(talks, key=lambda talk: talk['date'], reverse=True):
  year = item['date'].split('.', 1)[0]
  groups.setdefault(year, []).append(item)
 year_links = []
 sections = []
 for year, entries in groups.items():
  anchor = f'talks-{esc(year)}'
  year_links.append(f'<a href="#{anchor}">{esc(year)}</a>')
  count = len(entries)
  count_label = f'{count}件' if lang == 'ja' else f'{count} talk' + ('s' if count != 1 else '')
  entries_html = ''.join(record(item, lang) for item in entries)
  sections.append(
   f'<details class="talk-year" id="{anchor}"{" open" if not sections else ""}><summary><h3>'
   f'<span>{esc(year)}</span><small>{count_label}</small><span class="plus" aria-hidden="true"></span>'
   f'</h3></summary><ol class="talk-entries">{entries_html}</ol></details>'
  )
 nav_label = '講演・学会発表の開催年' if lang == 'ja' else 'Talks by year'
 total = f'全{len(talks)}件' if lang == 'ja' else f'{len(talks)} talks and presentations'
 return (
  f'<div class="talk-index"><span>{total}</span><nav aria-label="{nav_label}">'
  f'{"".join(year_links)}</nav></div>{"".join(sections)}'
 )
def paper(p,lang):
 role=('共同筆頭著者' if lang=='ja' else 'Co-first author') if p.get('coFirst') else ('筆頭著者' if lang=='ja' else 'First author') if p.get('first') else ''
 if p.get('corresponding'):
  role=('筆頭・責任著者' if lang=='ja' else 'First and corresponding author') if p.get('first') else ('責任著者' if lang=='ja' else 'Corresponding author')
 if p.get('type')=='conference_abstract':
  role='学会抄録' if lang=='ja' else 'Conference abstract'
 authors=esc(p['authorsPre'])+f'<strong>{esc(p["me"])}</strong>'+esc(p['authorsPost'])
 review=('査読あり' if lang=='ja' else 'Peer reviewed') if p.get('peerReviewed') else ('演題査読あり' if lang=='ja' else 'Reviewed abstract') if p.get('abstractReviewed') else ''
 kind={'letter': ('リサーチレター','Research Letter'), 'correspondence': ('レター（Correspondence）','Correspondence'), 'correction': ('訂正','Correction'), 'preprint': ('プレプリント（査読前）','Preprint (not peer reviewed)')}.get(p.get('type'), ('',''))[lang=='en']
 annotations=[(key,tag) for key,tag in (('review',review),('authorship',role),('kind',kind)) if tag]
 tags=''.join(f'<span class="{key}">{esc(tag)}</span>' for key,tag in annotations)
 note=f'<p class="publication-note">{esc(p["publicationNote"])}</p>' if p.get('publicationNote') else ''
 return f'''<li class="paper"{" data-reviewed" if p.get("peerReviewed") else ""}>
  <div class="paper-meta">{tags}</div>
  <h5 lang="{text_lang(p["title"])}"><a href="{esc(p["href"])}" target="_blank" rel="noopener noreferrer">{esc(p["title"])}{icon("external")}</a></h5>
  <p class="paper-source" lang="{text_lang(p["venue"])}">{esc(p["venue"])}</p>
  <p class="authors" lang="{text_lang(p["authorsPre"]+p["me"]+p["authorsPost"])}">{authors}</p>{note}
 </li>'''
def publication_groups(rows,lang):
 groups={}
 for year,item in rows: groups.setdefault(year,[]).append(item)
 return ''.join(f'<div class="publication-group"><h4 class="publication-year">{esc(year)}</h4><ol class="paper-list">'+''.join(paper(p,lang) for p in items)+'</ol></div>' for year,items in groups.items())
def timeline(lang):
 # Use the starts of clinical appointments and the ends of degrees in the CV.
 en = lang == 'en'
 positions = {job: period.split(' - ')[0] for period,job,_ in CV['positions']}
 degrees = {degree: period.split(' - ')[-1] for period,degree,_ in CV['education']}
 rows = [
  (degrees['PhD'], '博士（医学）取得', '長崎大学大学院医歯薬学総合研究科 医療科学専攻',
   'PhD, Nagasaki University', 'Graduate School of Biomedical Sciences'),
  (positions['Research Associate'], '長崎大学病院 臨床研究センター 助手', '',
   'Research Associate, Clinical Research Center', 'Nagasaki University Hospital'),
  (positions['Physician'], '長崎大学病院 麻酔集中治療部', '',
   'Physician, Anesthesiology and Intensive Care Medicine', 'Nagasaki University Hospital'),
  (positions['Junior Resident'], '長崎大学病院 初期臨床研修開始', '',
   'Junior residency, Nagasaki University Hospital', ''),
  (degrees['MD, School of Medicine'], '長崎大学医学部 卒業', '', 'MD, Nagasaki University', '')
 ]
 steps=[]
 for when,ja_title,ja_note,en_title,en_note in rows:
  title,note = (en_title,en_note) if en else (ja_title,ja_note)
  day = ',' in when
  dt = datetime.strptime(when, '%B %d, %Y' if day else '%B %Y')
  timestamp = dt.strftime('%Y-%m-%d' if day else '%Y-%m')
  when_text = dt.strftime('%Y.%m.%d' if day else '%Y.%m')
  extra = f'<small>{esc(note)}</small>' if note else ''
  steps.append(f'<li><time datetime="{timestamp}">{when_text}</time><div>{esc(title)}{extra}</div></li>')
 return f'<ol class="timeline">{"".join(steps)}</ol>'

def study_figure(x,lang):
 # Visible labels and geometry share the same estimates. Charts are keyed by DOI.
 f = R['figures'].get(x['href'])
 if not f: return ''
 if len(f['labels'][lang]) != len(f['values']):
  raise ValueError(f"Check figure labels for {x['href']} ({lang})")
 kind = f['type']
 rows = []
 for i,(label,value) in enumerate(zip(f['labels'][lang],f['values'])):
  if kind == 'risk':
   display = f'{value:.1f}<small>%</small>'
   mark = f'<i style="width:{value}%"></i>'
  elif kind == 'counts':
   display = str(value) + ('<small>件</small>' if lang=='ja' else '')
   mark = '<i></i>' * value
  elif kind == 'time':
   low,high = f['intervals'][i]
   scale = f['domain']
   assert 0 <= low <= value <= high <= scale
   unit = '時間' if lang == 'ja' else ' h'
   display = f'{value}<small>{unit}</small> <span class="ci">({low}–{high})</span>'
   mark = (f'<i class="interval" style="left:{low/scale:.1%};width:{(high-low)/scale:.1%}"></i>'
           f'<i class="estimate" style="left:{value/scale:.1%}"></i>')
  else:
   raise ValueError(kind)
  rows.append(f'<div><dt>{esc(label)}</dt><dd>{display}<span aria-hidden="true" class="plot">{mark}</span></dd></div>')
 return (f'<figure class="finding {kind}"><figcaption>{esc(f["caption"][lang])}</figcaption>'
         f'<dl>{"".join(rows)}</dl><p>{esc(f["note"][lang])}</p></figure>')

def selected_study(x,lang):
 en=lang=='en'
 context=f'<span class="visually-hidden"> {esc(x["title"])}</span>'
 label=('Read the paper' if en else '原著論文')+context
 code_link=link(x['code'],('Analysis code' if en else '解析コード')+context) if x.get('code') else ''
 return f'''<article class="selected-study">
  <h3 class="study-title">{esc(x["title"])}</h3>
  <div class="study-citation"><cite lang="en">{esc(x["journal"])}</cite><small>{esc(x["year"])} · {esc(x["role"])}</small></div>
  {study_figure(x,lang)}
  <div class="study-actions">
   <details class="study-details"><summary><span>{"Study details" if en else "研究の詳細"}{context}</span><span class="plus" aria-hidden="true"></span></summary>
    <div class="study-summary"><p>{esc(x["body"])}</p><p class="study-methods">{esc(x["methods"])}</p></div>
   </details>
   <div class="study-links">{link(x["href"],label)}{code_link}</div>
  </div>
 </article>'''

SOCIALS=[('researchmap','https://researchmap.jp/nakataka8228'),('Google Scholar',SCHOLAR),('ResearchGate',RESEARCHGATE),('ORCID','https://orcid.org/0009-0001-4214-3945'),('LinkedIn',LINKEDIN),('GitHub','https://github.com/nakashimatakaya'),('X','https://x.com/naka_takaya'),('note','https://note.com/nakashima_takaya')]
for_socials=''.join(link(url, name) for name, url in SOCIALS)
for lang in ['ja','en']:
 en=lang=='en';d=D[lang];cp=C[lang];base='../' if en else './'
 writings=d['writings']
 all_papers=[(g['year'],p) for g in d['pubYears'] for p in g['items']]
 papers=[(y,p) for y,p in all_papers if p.get('peerReviewed')]
 nav=[('profile','Profile' if en else 'プロフィール'),('research','Research' if en else '研究'),('publications','Publications' if en else '論文'),('writing','Writing' if en else '執筆・発信'),('talks','Talks' if en else '講演'),('teaching','Teaching' if en else '教育')]
 title=f'{ENGLISH_NAME} | Anesthesiology, critical care and biostatistics' if en else f"中島誉也（{CV['honorific_suffix']}） | 臨床と統計の橋渡しを。"
 heading_font='' if en else f'<link rel="preload" href="{base}fonts/zen-old-mincho-headings.woff2" as="font" type="font/woff2" crossorigin>'
 if en:
  hero_heading=f'''<p class="eyebrow motto">Clinical care. Statistical thinking.</p>
    <h1 class="specialty"><span>Anesthesiology</span> <span><i>&amp;</i> Biostatistics</span></h1>
    <p class="byline">{esc(ENGLISH_NAME)}</p>'''
 else:
  hero_heading=f'''<p class="eyebrow" lang="en">Anesthesiology <span>&amp;</span> Biostatistics</p>
    <p class="motto"><span>臨床と統計の</span><span>橋渡しを<span class="period">。</span></span></p>
    <h1 class="hero-name"><span>中島 誉也</span> <span class="degrees" lang="en">{esc(CV["honorific_suffix"])}</span></h1>'''
 hreflang='/en/' if en else '/'
 switch = (f'<a href="../" lang="ja" hreflang="ja" aria-label="日本語で読む">{icon("globe")}日本語</a>' if en
           else f'<a href="./en/" lang="en" hreflang="en">{icon("globe")}English</a>')
 news=d['news']
 role_rows=''.join(
  f'<div><dt>{esc(item["role"])} <span>{esc(item["place"])}</span></dt>'
  f'<dd>{role_description(item["description"],lang)}</dd></div>'
  for item in cp['heroRoles'])
 profile_intro=esc(cp['profileIntro'])
 profile_paper=esc(cp['profileResearch']).replace("Intensive Care Medicine",'<cite lang="en">Intensive Care Medicine</cite>')
 profiles=dict(SOCIALS)
 network=['researchmap','Google Scholar','ORCID','ResearchGate','LinkedIn']
 cv_link=link(f'{base}Takaya_Nakashima_CV.pdf?v={CV["updated_iso"]}', 'CV (PDF)' if en else '英文CV (PDF)')
 awards=''.join(f'<li><span>{esc(a["date"])}</span><div><h3>{link(a["href"],esc(a["title"])) if a.get("href") else esc(a["title"])}</h3><p>{esc(a["org"])}</p><p>{esc(a["desc"])}</p></div></li>' for a in d['awards'])
 societies=''.join(f'<li>{esc(x["name"])} <span>{esc(x["since"])}</span></li>' for x in d['societies'])
 themes=''.join(f'<div class="research-row"><span class="theme-no">0{i+1}</span><h4>{esc(x["title"])}</h4><p>{esc(x["body"])}</p></div>' for i,x in enumerate(cp['researchThemes']))
 worklinks=['https://app.j-ka.or.jp/#/dashboard','https://researchmap.jp/nakataka8228/presentations/55017365']
 works=''.join(f'<article><span class="eyebrow">{"WEB APPLICATION" if i==0 else "RESEARCH TOOL"}</span><h4>{esc(x["title"])}</h4><p>{esc(x["body"])}</p>{link(worklinks[i],"詳細を見る" if not en else "View project")}</article>' for i,x in enumerate(cp['works']))
 keywords=''.join(f'<li>{esc(x)}</li>' for x in d['keywords'])
 notes=''.join(f'<li><a href="{esc(x["href"])}" target="_blank" rel="noopener noreferrer"><span class="note-date">{esc(x["date"])}</span><h4 lang="{text_lang(x["title"])}">{esc(x["title"].replace(" — ","：" if not en else ": "))}</h4>{icon("external")}</a></li>' for x in d['notes'])
 publication_blocks=[]
 filters = [
  ('publications','All' if en else 'すべて',len(all_papers)),
  ('peer-reviewed','Peer reviewed' if en else '査読論文',len(papers))
 ]
 short_labels = {'papers': ('原著','Original articles'), 'letters': ('レター','Letters'), 'corrections': ('訂正','Corrections'), 'abstracts': ('学会抄録','Abstracts')}

 for record_type, anchor, labels in [
  ('journal_article','papers',('原著論文','Original articles')),
  ('correspondence','letters',('レター・Correspondence','Letters and correspondence')),
  ('correction','corrections',('訂正記事','Corrections')),
  ('conference_abstract','abstracts',('学会抄録','Conference abstracts')),
  ('preprint','preprints',('プレプリント','Preprints')),
 ]:
  included_types = {'correspondence', 'letter'} if record_type == 'correspondence' else {record_type}
  rows=[(y,p) for y,p in all_papers if p.get('type') in included_types]
  if not rows: continue
  heading=labels[en]
  filters.append((anchor,short_labels.get(anchor,labels)[en],len(rows)))
  body=publication_groups(rows,lang)
  publication_blocks.append(f'<section class="publications" id="{anchor}" aria-labelledby="{anchor}-title"><div class="publication-heading"><h3 id="{anchor}-title">{esc(heading)} <small>{len(rows)}</small></h3></div>{body}</section>')
 publications_html=''.join(publication_blocks)
 search_label='Title, journal, author, year or DOI' if en else '論文名、雑誌名、著者名、年、DOIで検索'
 placeholder='Title, author, DOI…' if en else '論文名・著者名・DOIなど'
 filter_label='Publication type' if en else '業績の種類'
 publication_links=''.join(
  f'<li{" hidden" if key in ("publications","peer-reviewed") else ""}><a href="#{key}"><span>{esc(name)}</span>'
  f'<span class="index-count">{count}</span></a></li>' for key,name,count in filters)
 publication_options=''.join(f'<option value="{key}" data-label="{esc(name)}">{esc(name)} ({count})</option>' for key,name,count in filters)
 publication_index=f'''<div class="publication-index"><div class="publication-tools">
  <div class="search-tools" hidden>
   <div class="search-box"><label for="paper-query" class="visually-hidden">{search_label}</label>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
    <input type="search" id="paper-query" placeholder="{placeholder}" spellcheck="false" autocomplete="off" aria-controls="publication-results">
    <button type="button" class="reset-search" hidden>{"Clear" if en else "クリア"}</button>
   </div>
   <label class="type-picker"><span>{filter_label}</span>
    <select aria-controls="publication-results">{publication_options}</select>{icon("chevron")}
   </label>
  </div>
  <nav aria-label="{filter_label}"><ul>{publication_links}</ul></nav>
 </div>
 </div>'''
 review_heading='学術誌の査読' if not en else 'Peer review service'
 review_items=''.join(f'<li>{esc(x["journal"])} <span>{esc(x["years"])}</span></li>' for x in CV.get('peer_review_service',[]))
 service_html=f'<div class="works"><div class="subsection-head"><h3>{review_heading}</h3></div><ul class="society-list">{review_items}</ul></div>' if review_items else ''
 cv_update=f'英文CVは{UPDATED.year}年{UPDATED.month}月{UPDATED.day}日に更新' if not en else f'Academic CV updated {UPDATED.day} {UPDATED:%B %Y}'
 research_jump=f'<a class="jump" href="#publications">{"Find a publication" if en else "論文を探す"}{icon("down")}</a>'
 profile_index=f'''<nav class="hero-index" aria-label="{'業績の概要' if not en else 'Portfolio index'}">
  <a href="#peer-reviewed"><strong>{len(papers)}</strong><span>{'査読論文' if not en else 'Peer-reviewed papers'}</span>{icon("down")}</a>
  <a href="#writing"><strong>{len(writings)}</strong><span>{'執筆・翻訳' if not en else 'Writing & translation'}</span>{icon("down")}</a>
  <a href="#talks"><strong>{len(d['talks'])}</strong><span>{'講演・発表' if not en else 'Talks & presentations'}</span>{icon("down")}</a>
 </nav>'''
 html_doc=f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>document.documentElement.classList.add("js-enabled");try {{ if (!matchMedia('(prefers-reduced-motion: reduce)').matches && localStorage.getItem('portfolio-motion') !== 'paused') document.documentElement.classList.add('hero-motion'); }} catch (_) {{}}</script>
<title>{esc(title)}</title>
<meta name="description" content="{esc(cp['heroLead'])}">
<meta name="google-site-verification" content="hvCwo7Q3kKA7HeCOFgV9Li-8ylirtfjILbhXgrMBvk4">
<link rel="canonical" href="https://nakashimatakaya.github.io{hreflang}">
<link rel="alternate" hreflang="ja" href="https://nakashimatakaya.github.io/">
<link rel="alternate" hreflang="en" href="https://nakashimatakaya.github.io/en/">
<link rel="alternate" hreflang="x-default" href="https://nakashimatakaya.github.io/en/">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(cp['heroLead'])}">
<meta property="og:type" content="profile">
<meta property="og:url" content="https://nakashimatakaya.github.io{hreflang}">
<meta property="og:image" content="https://nakashimatakaya.github.io/share-{lang}.jpg?v={ASSET_VERSION}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{'Takaya Nakashima, MD, PhD, Nagasaki University Hospital' if en else '長崎大学病院の麻酔科医・生物統計家 中島誉也'}">
<meta property="og:locale" content="{'en_US' if en else 'ja_JP'}">
<meta property="og:locale:alternate" content="{'ja_JP' if en else 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:creator" content="@naka_takaya">
<meta name="twitter:image" content="https://nakashimatakaya.github.io/share-{lang}.jpg?v={ASSET_VERSION}">
<meta name="twitter:image:alt" content="{'Takaya Nakashima, MD, PhD, Nagasaki University Hospital' if en else '長崎大学病院の麻酔科医・生物統計家 中島誉也'}">
<meta name="theme-color" content="#fbf8f2">
<link rel="icon" href="{base}favicon.svg?v={ASSET_VERSION}" type="image/svg+xml">
<link rel="preload" href="{base}portrait.jpg" as="image" fetchpriority="high">
{heading_font}
<link rel="preload" href="{base}fonts/newsreader-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{base}fonts/newsreader-latin-standard-italic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{base}style.css?v={ASSET_VERSION}">
<script defer src="{base}site.js?v={ASSET_VERSION}" onerror="document.documentElement.classList.remove('js-enabled')"></script>
<script type="application/ld+json">{json.dumps({'@context':'https://schema.org','@type':'Person','name':'中島誉也','alternateName':'Takaya Nakashima','honorificSuffix':CV['honorific_suffix'],'jobTitle':'Anesthesiologist and Biostatistician','url':'https://nakashimatakaya.github.io/','image':'https://nakashimatakaya.github.io/portrait.jpg','worksFor':{'@type':'Organization','name':'Nagasaki University Hospital'},'sameAs':[url for _,url in SOCIALS]},ensure_ascii=False)}</script>
</head>
<body>
<div class="scroll-progress" aria-hidden="true"></div>
<a class="skip-link" href="#main">{'本文へ' if not en else 'Skip to content'}</a>
<header class="site-header">
 <div class="header-inner">
  <a class="brand" href="#top" aria-label="{'Takaya Nakashima, home' if en else '中島誉也 トップへ'}"><img src="{base}favicon.svg?v={ASSET_VERSION}" width="48" height="48" alt=""></a>
  <button class="menu-toggle" aria-expanded="false" aria-controls="site-nav"><span>{'メニュー' if not en else 'Menu'}</span><i aria-hidden="true"></i></button>
  <nav id="site-nav" aria-label="{'メインナビゲーション' if not en else 'Main navigation'}">{''.join(f'<a href="#{a}">{b}</a>' for a,b in nav)}<a class="nav-contact" href="#contact">{'お問い合わせ' if not en else 'Contact'}</a></nav>
  <nav class="language" aria-label="Language">{switch}</nav>
 </div>
</header>
<main id="main">
<section class="hero" id="top">
 <div class="hero-inner container">
  <div class="hero-copy">
   <div class="hero-heading">
    {hero_heading}
   </div>
   <dl class="hero-lead">{role_rows}</dl>
   <div class="hero-links"><a class="button" href="#selected-research">{'代表研究を見る' if not en else 'Selected research'}{icon("down")}</a><a class="quiet-link" href="{base}Takaya_Nakashima_CV.pdf?v={CV["updated_iso"]}" target="_blank" rel="noopener noreferrer">{'英文CV' if not en else 'CV'} <small>PDF</small>{icon("external")}</a></div>
  </div>
  <div class="hero-photo"><img src="{base}portrait.jpg" alt="{'中島誉也のポートレート' if not en else 'Portrait of Takaya Nakashima'}" width="1968" height="1968" fetchpriority="high"></div>
 </div>
</section>
<aside class="news"><a class="container" href="{esc(news['href'])}" target="_blank" rel="noopener noreferrer">
 <span class="news-label"><span lang="en">News</span><time datetime="{esc(news['date'].replace('.','-'))}">{esc(news['date'])}</time></span>
 <span class="news-title">{esc(news['title'])}</span>{icon("external")}
</a></aside>
<section class="section container" id="profile">
 {section_head('01','PROFILE','プロフィール' if not en else 'About me',extra=profile_index)}
 <div class="profile-grid">
  <div class="profile-copy">
   <p class="profile-lead">{profile_intro}</p>
   <p>{esc(cp['profileBody'])}</p><p>{profile_paper}</p>
   <div class="inline-links">{''.join(link(profiles[name],name) for name in network)}{cv_link}</div>
   <p class="cv-updated">{esc(cv_update)}</p>
  </div>
  <div class="profile-history">
   <h3>{"Education and appointments" if en else "略歴"}</h3>{timeline(lang)}
   <dl class="profile-facts">
    <div><dt>{"Skills" if en else "資格・使用言語"}</dt><dd>{"JSS Certificate, Grade Pre-1 · R and Python" if en else "統計検定 準1級　R・Python"}</dd></div>
    <div><dt>e-Rad</dt><dd>{"Researcher number" if en else "研究者番号"} {esc(CV['erad_researcher_number'])}</dd></div>
   </dl>
  </div>
 </div>
 <details class="disclosure profile-details" id="awards"><summary><span>{'受賞・所属学会' if not en else 'Awards & memberships'}</span><span aria-hidden="true" class="plus"></span></summary><div class="award-grid"><ol class="award-list">{awards}</ol><div><h3>{'所属学会' if not en else 'Memberships'}</h3><ul class="society-list">{societies}</ul></div></div></details>
 <details class="disclosure" id="funding"><summary><span>{'研究助成' if not en else 'Research funding'}</span><span aria-hidden="true" class="plus"></span></summary><ol class="record-list">{''.join(record(x,lang,'funding') for x in d['funding'])}</ol></details>
</section>
<section class="section research-section" id="research"><div class="container">
 <div class="selected-research" id="selected-research">
  {section_head('02','RESEARCH','代表研究' if not en else 'Selected research',cp['researchIntro'],research_jump)}
  <div class="study-group" data-reveal>{''.join(selected_study(x,lang) for x in R[lang]['items'])}</div>
 </div>
 <details class="disclosure methods"><summary><span>{'研究領域と解析方法' if not en else 'Research focus & methods'}</span><span class="plus" aria-hidden="true"></span></summary>
 <div class="research-themes">{themes}</div>
 <div class="keyword-area"><h3>{"Research keywords" if en else "研究キーワード"}</h3><ul>{keywords}</ul></div></details>
</div></section>
<section class="section container publications-section" id="publications">
 {section_head('03','PUBLICATIONS','論文・抄録' if not en else 'Publications',extra=link(SCHOLAR,'Google Scholar','index-source'))}
 <div class="catalog" id="peer-reviewed">
 {publication_index}
 <div class="publication-body">
  <div class="query-summary" role="status"></div>
  <div id="publication-results">{publications_html}</div>
  <button type="button" class="more-papers" aria-controls="publication-results" hidden></button>
 </div>
 </div>
 <details class="disclosure" id="works"><summary><span>{'開発・制作' if not en else 'Tools & applications'}</span><span aria-hidden="true" class="plus"></span></summary><div class="work-grid">{works}</div></details>
</section>
<section class="section container" id="writing">
 {section_head('04','WRITING','執筆と発信' if not en else 'Writing & articles',cp['writingIntro'])}
 <ol class="record-list writing-list">{''.join(record(w,lang,'writing') for w in writings[:4])}</ol><details class="disclosure"><summary><span>{'これまでの執筆・翻訳を見る' if not en else 'Earlier writing & translation'}</span><span class="plus" aria-hidden="true"></span></summary><ol class="record-list">{''.join(record(w,lang,'writing') for w in writings[4:])}</ol></details>
 <div class="notes" id="note"><div class="subsection-head"><h3>note</h3>{link('https://note.com/nakashima_takaya','記事一覧' if not en else 'All articles')}</div><ul>{notes}</ul></div>
</section>
<section class="section talks-section" id="talks"><div class="container">
 {section_head('05','TALKS','講演・学会発表' if not en else 'Talks & presentations')}
 {talk_archive(d['talks'],lang)}
</div></section>
<section class="section container" id="teaching">
 {section_head('06','TEACHING','担当授業・講座' if not en else 'Teaching',cp['teachingIntro'])}
 <ol class="record-list teaching-list">{''.join(record(x,lang,'teaching') for x in d['teaching'])}</ol>{service_html}
</section>
<section class="contact-section" id="contact"><div class="container contact-grid" data-reveal><div><p class="contact-label" lang="en">Contact</p><h2>{'共同研究・講演のご相談' if not en else 'Get in touch'}</h2><p>{esc(cp['contactBody'])}</p></div><div class="contact-links"><a class="email" href="mailto:takaya.nakashima@nagasaki-u.ac.jp">takaya.nakashima<span>@nagasaki-u.ac.jp</span>{icon("external")}</a><div class="inline-links">{for_socials}</div></div></div></section>
</main>
<footer class="container site-footer"><span class="footer-name" lang="en">Nagasaki, Japan</span><button class="motion-toggle" type="button" aria-pressed="false" hidden><span aria-hidden="true">Ⅱ</span><span class="motion-label">{"Motion" if en else "動き"}</span></button><p>© 2026 {'Takaya Nakashima' if en else '中島誉也'}</p><a href="#top">{'ページ上部へ' if not en else 'Back to top'}{icon("up")}</a></footer>
</body>
</html>'''
 path=ROOT/'en/index.html' if en else ROOT/'index.html';path.parent.mkdir(exist_ok=True,parents=True);path.write_text(html_doc,encoding='utf-8')
print('Built Japanese and English static pages')
