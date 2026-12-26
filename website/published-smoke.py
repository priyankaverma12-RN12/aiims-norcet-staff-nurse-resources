"""Verify the actual published UI and exact deployment inventory, not just a local fixture."""
import json
import os
import time
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlencode, urljoin, urlsplit, parse_qs
from playwright.sync_api import sync_playwright, expect

site=Path(__file__).resolve().parent
base=os.environ["SITE_URL"].rstrip("/")+"/"
expected=json.loads((site/"study-metrics.json").read_text(encoding="utf-8"))
audit=json.loads((site/"source-audit.json").read_text(encoding="utf-8"))
commit=expected["sourceCommit"]
assert commit==os.environ["GITHUB_SHA"], "Inventory checkout differs from deployment commit"
chapter=next(c for c in expected["chapters"] if c["id"]=="Nursing-Foundations")
for c in expected["chapters"]:
    for key,total in c["totals"].items():
        assert total==sum(f["slots"] for f in c["records"] if f["category"]==key)
    print("LIVE INVENTORY CHAPTER:",c["id"],json.dumps(c["totals"],sort_keys=True),flush=True)


# The trusted checkout, not the live page, defines required version declarations.
# Keep the fixed required asset set so a missing declaration cannot weaken the gate.
REQUIRED_VERSIONED_ASSETS = {"styles.css","ambient.css","studio.css","design-system.css","studio.js","app.js","titles.js","progress.js","routine.js","study-ui.js","quiz.js","timing.js","media.js","favicon.svg"}

class VersionedAssetParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.versions = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "script":
            ref = attrs.get("src")
        elif tag == "link" and attrs.get("rel","").lower() in ("stylesheet","icon"):
            ref = attrs.get("href")
        else:
            return
        if not ref:
            return
        url = urlsplit(ref)
        if url.scheme or url.netloc:
            return
        filename = url.path.removeprefix("./")
        if filename not in REQUIRED_VERSIONED_ASSETS:
            return
        assert filename not in self.versions, "Duplicate checked-out asset declaration: " + filename
        versions = parse_qs(url.query, keep_blank_values=True).get("v",[])
        assert len(versions) == 1 and versions[0].strip(), "Invalid checked-out asset version: " + filename
        self.versions[filename] = versions[0]

def checkout_asset_versions(html):
    parser = VersionedAssetParser()
    parser.feed(html)
    parser.close()
    assert set(parser.versions) == REQUIRED_VERSIONED_ASSETS, "Missing checked-out asset declarations: " + str(sorted(REQUIRED_VERSIONED_ASSETS - set(parser.versions)))
    return parser.versions

def verify_month_outcomes(page):
    # Isolated browser fixture. Restore exact previous history, including absent storage.
    backup=page.evaluate("()=>localStorage.getItem(routineKey)")
    year=page.locator("#study-history-year")
    old_year=year.input_value()
    disclosure=page.locator("#metrics-personal .history-disclosure").first
    was_open=disclosure.get_attribute("open") is not None
    try:
        page.evaluate("""()=>{const d=emptyRoutine();d.days={'2020-12-01':{fixture:['a','a','b','legacy']},'2020-12-02':{fixture:['c','d']}};d.outcomes={'2020-12-01':{fixture:{a:'correct',b:'incorrect',skip:'skipped'}},'2020-12-02':{fixture:{c:'correct',d:'correct'}},'2020-11-01':{fixture:{skip:'skipped'}}};localStorage.setItem(routineKey,JSON.stringify(d));document.dispatchEvent(new CustomEvent('study-progress-change'))}""")
        if not was_open:
            disclosure.locator(":scope > summary").click()
        year.select_option("rolling")
        assert page.locator(".history-month").evaluate_all("els=>els.map(e=>e.dataset.month).join()===rollingMonthKeys().join()")
        expect(page.locator(".history-year-summary")).to_be_visible()
        # Exercise the rolling range with two months and an excluded older month.
        page.evaluate("""()=>{const d=JSON.parse(localStorage.getItem(routineKey));const keys=rollingMonthKeys();const t=localDay(),p=keys[1]+'-01',old=offsetDay(keys[11]+'-01',-1);d.days[t]={rolling:['a','a','b']};d.outcomes[t]={rolling:{a:'correct',b:'incorrect',skip:'skipped'}};d.days[p]={rolling:['c']};d.outcomes[p]={rolling:{c:'correct'}};d.days[old]={rolling:['excluded']};d.outcomes[old]={rolling:{excluded:'incorrect'}};localStorage.setItem(routineKey,JSON.stringify(d));document.dispatchEvent(new CustomEvent('study-progress-change'))}""")
        annual=page.locator(".history-year-summary")
        for kind,value in [('total','4'),('solved','3'),('correct','2'),('incorrect','1'),('unanswered','1'),('accuracy','66.7%')]:
            expect(annual.locator(f'.history-outcome[data-kind="{kind}"] .history-outcome-value')).to_have_text(value)
        assert page.locator(".history-month").evaluate_all("els=>els.every((e,i)=>!i||e.getBoundingClientRect().top>els[i-1].getBoundingClientRect().top)")
        year.select_option("2020")
        month=page.locator('[data-month="2020-12"]')
        for kind,value in [('total','6'),('solved','5'),('correct','3'),('incorrect','1'),('unanswered','1'),('accuracy','75.0%')]:
            expect(month.locator(f'.history-outcome[data-kind="{kind}"] .history-outcome-value')).to_have_text(value)
        for kind,value in [('correct','75.0%'),('incorrect','25.0%'),('unanswered','16.7%')]:
            expect(month.locator(f'.history-outcome[data-kind="{kind}"] .history-outcome-percent')).to_have_text(value)
        expect(month.locator(".history-unknown")).to_contain_text("1 solved with no recorded result")
        skipped=page.locator('[data-month="2020-11"]')
        expect(skipped.locator('.history-outcome[data-kind="unanswered"] .history-outcome-value')).to_have_text("1")
        expect(skipped.locator('.history-outcome[data-kind="accuracy"] .history-outcome-value')).to_have_text("—")
        assert month.locator(".history-outcome-grid").evaluate("e=>e.scrollWidth<=e.clientWidth+2")
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth+2")
    finally:
        page.evaluate("""raw=>{if(raw===null)localStorage.removeItem(routineKey);else localStorage.setItem(routineKey,raw);document.dispatchEvent(new CustomEvent('study-progress-change'))}""",backup)
        year.select_option(old_year)
        if not was_open:
            disclosure.locator(":scope > summary").click()
    print("Monthly history: deduplicated counts, weighted accuracy, skips, unknown grades and responsive fit passed",flush=True)

def verify_ambient_cards(page,selector,count,distinct=True):
    cards=page.locator(selector)
    expect(cards).to_have_count(count)
    # Verify neutral paper surfaces, a single accent for the continue action, and no clipped layout.
    for theme in ("light","dark"):
        previous=page.evaluate("document.documentElement.dataset.theme")
        try:
            page.evaluate("theme=>document.documentElement.dataset.theme=theme",theme)
            # Read the settled styles; theme changes may be delivered across a render frame.
            page.wait_for_timeout(200)
            styles=cards.evaluate_all("""els=>{const probe=document.createElement('span');document.body.append(probe);probe.style.backgroundColor='var(--paper)';const paper=getComputedStyle(probe).backgroundColor;probe.style.backgroundColor='var(--accent-bg)';const accent=getComputedStyle(probe).backgroundColor;probe.remove();return els.map(e=>{const s=getComputedStyle(e);const primary=e.dataset.actionKind==='continue'||(e.classList.contains('primary-daily')&&!e.closest('.daily-actions').querySelector('[data-action-kind=continue]'));return {kind:e.dataset.actionKind||e.dataset.kind||e.dataset.category||e.dataset.period||'',border:parseFloat(s.borderTopWidth),image:s.backgroundImage,background:s.backgroundColor,expected:primary?accent:paper,tint:s.getPropertyValue('--surface-tint').trim()}})}""")
            assert all(s["border"]<=1 and s["image"]=="none" and s["background"]==s["expected"] for s in styles), (selector,theme,styles)
            assert not distinct or len({s["tint"] for s in styles})==len(styles), (selector,theme,styles)
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth+2")
        finally:
            page.evaluate("theme=>document.documentElement.dataset.theme=theme",previous)

def verify_daily_palette(page):
    cards=page.locator("#daily-study .daily-action")
    verify_ambient_cards(page,"#daily-study .daily-action",cards.count())
    for theme in ("light","dark"):
        previous=page.evaluate("document.documentElement.dataset.theme")
        try:
            page.evaluate("theme=>document.documentElement.dataset.theme=theme",theme)
            assert cards.evaluate_all("""els=>els.every(e=>{const c={quick:'violet',revision:'amber',mistakes:'rose',continue:'green'}[e.dataset.actionKind];const s=getComputedStyle(e);return c&&s.getPropertyValue('--surface-edge').trim()===s.getPropertyValue('--edge-'+c).trim()&&e.scrollWidth<=e.clientWidth+2&&e.getBoundingClientRect().height>=44})""")
            if page.viewport_size["width"]<=600:
                assert cards.evaluate_all("els=>els.every((e,i)=>i===0||e.getBoundingClientRect().top>=els[i-1].getBoundingClientRect().bottom-1)")
        finally:
            page.evaluate("theme=>document.documentElement.dataset.theme=theme",previous)

def verify_inventory_donut(page):
    donut=page.locator(".inventory-donut")
    expect(donut).to_be_visible()
    expect(page.locator(".inventory-distribution")).to_have_count(0)
    assert donut.evaluate("""e=>{const r=e.getBoundingClientRect();const sum=[...document.querySelectorAll('.inventory-tile-count')].reduce((n,x)=>n+Number(x.textContent.replace(/,/g,'')),0);return Math.abs(r.width-r.height)<2&&Number(e.querySelector('strong').textContent.replace(/,/g,''))===sum&&(sum?getComputedStyle(e).backgroundImage.includes('conic-gradient'):e.dataset.empty==='true'&&getComputedStyle(e).backgroundImage==='none')}""")
    assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth+2")

def verify_video_folders(page):
    verify_inventory_donut(page)
    # Exercise zero inventory even if every real chapter has questions. Restore the
    # in-memory fixture immediately; never change learner storage or source data.
    page.evaluate("""async()=>{const d=await getMetrics();window.__donutTotals=d.chapters.map(c=>[c,c.totals]);for(const c of d.chapters)c.totals=Object.fromEntries(Object.keys(c.totals).map(k=>[k,0]));document.querySelector('#progress-chapter').dispatchEvent(new Event('change'))}""")
    try:
        expect(page.locator(".inventory-donut")).to_have_attribute("data-empty","true")
        expect(page.locator(".inventory-donut-center strong")).to_have_text("0")
        expect(page.locator(".inventory-donut")).to_have_attribute("aria-label","No available questions")
        verify_inventory_donut(page)
    finally:
        page.evaluate("""()=>{for(const [c,t] of window.__donutTotals)c.totals=t;delete window.__donutTotals;document.querySelector('#progress-chapter').dispatchEvent(new Event('change'))}""")
    verify_inventory_donut(page)
    verify_ambient_cards(page,".progress-video-summary .video-library-tile",3)
    verify_ambient_cards(page,".progress-inventory .inventory-tile",5)
    expect(page.locator(".progress-video-summary .video-library-tile")).to_have_count(3)
    assert page.locator(".progress-video-summary .video-library-tile").evaluate_all("els=>els.map(e=>e.dataset.kind).join() === 'theory,mcq,pyq'")
    assert page.locator(".video-library-total strong").evaluate("e=>Number(e.textContent.replace(/,/g,''))>0")
    assert page.locator(".video-library-tile strong").evaluate_all("els=>els.every(e=>Number.isFinite(Number(e.textContent.replace(/,/g,''))))")
    # Video-only view does not modify any completion marks or question inventory.
    toggle=page.locator("#progress-filter-toggle")
    originally_open=toggle.get_attribute("aria-expanded")=="true"
    if not originally_open: toggle.click()
    page.locator("#progress-kind").select_option("videos")
    toggle.click()
    card=page.locator('.completion-chapter[data-chapter="Nursing-Foundations"]')
    if card.get_attribute("open") is None:
        card.locator(":scope > summary").click()
    for kind in ("theory","mcq","pyq"):
        group=card.locator(f'.completion-category[data-kind="{kind}"]')
        verify_ambient_cards(page,f'.completion-chapter[data-chapter="Nursing-Foundations"] .completion-category[data-kind="{kind}"]',1)
        assert group.evaluate("e=>{const s=getComputedStyle(e),key={theory:'blue',mcq:'violet',pyq:'amber'}[e.dataset.kind];return s.getPropertyValue('--surface-edge').trim()===s.getPropertyValue('--edge-'+key).trim()}")
        video_count=page.evaluate("async kind=>{const d=await getMetrics();return new Set(d.videoCatalog['Nursing-Foundations'].filter(v=>v.kind===kind).map(v=>v.id)).size}",kind)
        count_label={"theory":"YouTube theory lecture","mcq":"YouTube MCQ practice video","pyq":"YouTube PYQ discussion video"}[kind]
        expect(group.locator(":scope > summary .section-count-title .study-tag")).to_have_text({"theory":"Theory","mcq":"MCQ","pyq":"PYQ"}[kind])
        expect(group.locator(":scope > summary .section-video-count")).to_have_attribute("aria-label",f"{video_count} {count_label}{'s' if video_count!=1 else ''}")
        expect(group.locator(":scope > summary .section-video-count")).to_contain_text(f"{video_count} video")
        expect(group.locator(":scope > summary .section-video-count .youtube-play-icon")).to_be_visible()
        assert group.locator(":scope > summary").evaluate("""e=>{const title=e.querySelector('.section-count-title').getBoundingClientRect(),counts=e.querySelector('.section-count-inventory').getBoundingClientRect();return window.innerWidth<=600?counts.top>=title.bottom-2&&e.scrollWidth<=e.clientWidth+2:counts.left>=title.right-2&&Math.abs(title.top-counts.top)<Math.max(title.height,counts.height)&&e.getBoundingClientRect().height<=100}"""),"Section labels and counts must fit in a compact side-by-side row"

        expect(group.locator(":scope > summary .section-video-status")).to_have_text(f"0 / {video_count} videos done")

        if group.get_attribute("open") is None:
            group.locator(":scope > summary").click()
        assert group.evaluate("e=>parseFloat(getComputedStyle(e).borderInlineStartWidth)===3")
        folder=group.locator(f'.progress-video-folder[data-video-kind="{kind}"]')
        expect(folder).to_be_visible()
        assert folder.evaluate("e=>parseFloat(getComputedStyle(e).borderInlineStartWidth)===2")
        expect(folder.locator(":scope > summary .youtube-play-icon")).to_be_visible()
        expect(folder.locator(":scope > summary .video-chevron")).to_be_visible()
        if page.viewport_size["width"]<=600:
            assert folder.locator(":scope > summary strong").evaluate("e=>e.getBoundingClientRect().width>=70&&getComputedStyle(e).wordBreak==='normal'")
            assert group.locator(":scope > summary .section-video-count").evaluate("e=>getComputedStyle(e.lastElementChild).whiteSpace==='nowrap'")
        expect(folder.locator(f':scope > summary .study-tag[data-kind="video-{kind}"]')).to_be_visible()
        folder.locator(":scope > summary").click()
        topic=folder.locator(".progress-video-topic").first
        expect(topic).to_be_visible()
        topic.locator(":scope > summary").click()
        expect(topic.locator(".progress-video-item a[href^='https://www.youtube.com/watch?v=']").first).to_be_visible()
        assert folder.locator(".progress-video-item").count()>0
        expect(topic.locator(".video-watch-link .youtube-play-icon").first).to_be_visible()
        row=topic.locator(".progress-video-item").first
        done=row.locator(".video-done-toggle")
        expect(done).to_be_visible()
        expect(done).to_have_attribute("aria-pressed","false")
        vid=done.get_attribute("data-video-done")
        if kind=="theory":
            assert page.evaluate("""async()=>{const d=await getMetrics(),all=Object.values(d.videoCatalog).flat(),practice=new Set(all.filter(v=>v.kind!=='theory').map(v=>v.id));return all.every(v=>v.kind!=='theory'||!practice.has(v.id))}""")
            watch=row.locator(".video-watch-link")
            title=watch.locator("span").last.text_content()
            # Exercise the real click handler, but avoid opening an external tab in CI.
            watch.evaluate("e=>{e.addEventListener('click',x=>x.preventDefault(),{once:true});e.click()}")
            home=page.context.new_page()
            home.goto(page.url.split("?")[0])
            expect(home.locator("#video-resume-panel")).to_be_visible()
            expect(home.locator("#video-resume-panel > summary .youtube-play-icon")).to_be_visible()
            expect(home.locator("#home-video-resume .video-watch-link")).to_contain_text(title)
            expect(home.locator("#home-video-resume .video-watch-link")).to_have_attribute("href","https://www.youtube.com/watch?v="+vid)
            assert home.evaluate("document.documentElement.scrollWidth <= window.innerWidth+2")
            home.reload()
            expect(home.locator("#home-video-resume .video-watch-link")).to_contain_text(title)
            home.locator("#home-video-resume .video-done-toggle").click()
            expect(home.locator("#home-video-resume .video-watch-link")).to_have_count(0)
            page.evaluate("id=>setVideoDone(id,false)",vid)
            expect(done).to_have_attribute("aria-pressed","false")
            home.close()
            page.evaluate("localStorage.removeItem('nursing-video-recent-v1')")

        height=row.bounding_box()["height"]
        assert done.bounding_box()["height"]>=43
        assert row.evaluate("e=>Math.abs(e.querySelector('.video-watch-link').getBoundingClientRect().top-e.querySelector('.video-done-toggle').getBoundingClientRect().top)<e.querySelector('.video-watch-link').getBoundingClientRect().height")
        saved_before=page.evaluate("()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k!=='nursing-video-done-v1'))")
        video_status=page.locator(".progress-video-summary .video-overall-status")
        completed_before=int(video_status.get_attribute("data-video-completed"))
        folder_status=folder.locator(":scope > summary [data-video-progress]")
        topic_status=topic.locator(":scope > summary [data-video-progress]")
        folder_before=int(folder_status.get_attribute("data-video-completed"))
        topic_before=int(topic_status.get_attribute("data-video-completed"))
        metrics_page=page.context.new_page()
        metrics_page.goto(page.url.split("?")[0]+"?metrics=1&chapter=Nursing-Foundations")
        tile=metrics_page.locator("#metrics-totals [data-category=videos]")
        expect(tile).to_be_visible(timeout=30000)
        metric_status=tile.locator(".video-overall-status")
        expect(metric_status).to_have_attribute("data-video-total",str(page.evaluate("async()=>new Set((await getMetrics()).videoCatalog['Nursing-Foundations'].map(v=>v.id)).size")))
        metric_before=int(metric_status.get_attribute("data-video-completed"))
        expect(tile.get_by_role("link",name="My videos")).to_have_attribute("href","./?progress=1&kind=videos&chapter=Nursing-Foundations")
        expect(tile.locator("[data-pending-videos]")).to_have_attribute("href","./?progress=1&kind=videos&videoStatus=pending&chapter=Nursing-Foundations")
        chapter_panel=metrics_page.locator("#metrics-video-chapters")
        expect(chapter_panel).to_be_visible()
        assert chapter_panel.get_attribute("open") is None
        chapter_panel.locator(":scope > summary").click()
        chapter_row=chapter_panel.locator('.chapter-video-row[data-chapter="Nursing-Foundations"]')
        expect(chapter_panel.locator(".chapter-video-row")).to_have_count(1)
        chapter_status=chapter_row.locator(".chapter-video-status")
        expect(chapter_status).to_have_attribute("data-video-total",metric_status.get_attribute("data-video-total"))
        expect(chapter_status).to_have_attribute("data-video-completed",str(metric_before))
        expect(chapter_row.locator("[data-pending-videos]")).to_have_attribute("href","./?progress=1&kind=videos&videoStatus=pending&chapter=Nursing-Foundations")
        assert metrics_page.evaluate("document.documentElement.scrollWidth <= window.innerWidth+2")
        done.click()
        expect(video_status).to_have_attribute("data-video-completed",str(completed_before+1))
        expect(folder_status).to_have_attribute("data-video-completed",str(folder_before+1))
        expect(topic_status).to_have_attribute("data-video-completed",str(topic_before+1))
        expect(metric_status).to_have_attribute("data-video-completed",str(metric_before+1))
        expect(chapter_status).to_have_attribute("data-video-completed",str(metric_before+1))
        expect(chapter_status).to_have_text(metric_status.inner_text())
        expect(done).to_have_attribute("aria-pressed","true")
        assert page.evaluate("id=>JSON.parse(localStorage.getItem('nursing-video-done-v1')).includes(id)",vid)
        assert abs(row.bounding_box()["height"]-height)<2
        # A new page in the same browser restores the saved video state.
        if kind=="theory":
            other=page.context.new_page()
            other.goto(page.url)
            expect(other.locator("#progress-summary .progress-video-summary")).to_be_visible(timeout=30000)
            assert other.evaluate("id=>loadVideoDone().has(id)",vid)
            other.close()
        done.click()
        expect(video_status).to_have_attribute("data-video-completed",str(completed_before))
        expect(folder_status).to_have_attribute("data-video-completed",str(folder_before))
        expect(topic_status).to_have_attribute("data-video-completed",str(topic_before))
        expect(metric_status).to_have_attribute("data-video-completed",str(metric_before))
        expect(chapter_status).to_have_attribute("data-video-completed",str(metric_before))
        if kind=="theory":
            # Both global and chapter-specific links must follow the current Metrics scope.
            metrics_page.evaluate("()=>{const s=document.querySelector('#metrics-chapter');s.value='';s.dispatchEvent(new Event('change'))}")
            expect(tile.locator("[data-pending-videos]")).to_have_attribute("href","./?progress=1&kind=videos&videoStatus=pending")
            expect(chapter_panel.locator(".chapter-video-row")).to_have_count(metrics_page.evaluate("async()=> (await getMetrics()).chapters.length"))
            metrics_page.evaluate("()=>{const s=document.querySelector('#metrics-chapter');s.value='Nursing-Foundations';s.dispatchEvent(new Event('change'))}")
            expect(tile.locator("[data-pending-videos]")).to_have_attribute("href","./?progress=1&kind=videos&videoStatus=pending&chapter=Nursing-Foundations")
            expect(chapter_panel.locator(".chapter-video-row")).to_have_count(1)
            storage_before_link=metrics_page.evaluate("()=>Object.fromEntries(Object.entries(localStorage))")
            tile.locator("[data-pending-videos]").click()
            expect(metrics_page.locator("#progress-kind")).to_have_value("videos",timeout=30000)
            expect(metrics_page.locator("#progress-chapter")).to_have_value("Nursing-Foundations")
            expect(metrics_page.locator("#progress-filter")).to_have_value("pending")
            expected_pending=metrics_page.evaluate("async()=>{const d=await getMetrics();return videoCompletionMetrics(d.videoCatalog['Nursing-Foundations'],loadVideoDone()).pending}")
            expect(metrics_page.locator("#progress-status")).to_have_text(f"{expected_pending} linked videos")
            assert metrics_page.evaluate("()=>Object.fromEntries(Object.entries(localStorage))")==storage_before_link
            metrics_page.goto(page.url.split("?")[0]+"?metrics=1&chapter=Nursing-Foundations")
            expect(chapter_panel).to_be_visible(timeout=30000)
            chapter_panel.locator(":scope > summary").click()
            chapter_row.locator("[data-pending-videos]").click()
            expect(metrics_page.locator("#progress-filter")).to_have_value("pending",timeout=30000)
            expect(metrics_page.locator("#progress-chapter")).to_have_value("Nursing-Foundations")
            expect(metrics_page.locator("#progress-status")).to_have_text(f"{expected_pending} linked videos")
            assert metrics_page.evaluate("()=>Object.fromEntries(Object.entries(localStorage))")==storage_before_link
        metrics_page.close()
        expect(done).to_have_attribute("aria-pressed","false")
        assert not page.evaluate("id=>JSON.parse(localStorage.getItem('nursing-video-done-v1')).includes(id)",vid)
        assert page.evaluate("()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k!=='nursing-video-done-v1'))")==saved_before

        expect(topic.locator(f'.video-item-labels .study-tag[data-kind="video-{kind}"]').first).to_be_visible()
        expect(folder.locator('a[href*="youtube.com/results"]')).to_have_count(0)
        expect(folder.locator(".progress-video-discovery,.video-evidence-note")).to_have_count(0)
        expect(folder.get_by_text("Existing topic-linked reference",exact=False)).to_have_count(0)
        expect(group.locator(".completion-resource")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth+2")
    toggle.click()
    # Status filters operate on unique video IDs, not question completion.
    original_chapter=page.locator("#progress-chapter").input_value()
    page.locator("#progress-chapter").select_option("Nursing-Foundations")
    total=page.evaluate("async()=>new Set((await getMetrics()).videoCatalog['Nursing-Foundations'].map(v=>v.id)).size")
    expect(page.locator("#progress-status")).to_have_text(f"{total} linked videos")
    page.locator("#progress-filter").select_option("done")
    expect(page.locator("#progress-status")).to_have_text("0 linked videos")
    expect(page.get_by_text("No matching videos.",exact=True)).to_be_visible()
    other=page.context.new_page()
    other.goto(page.url.split("?")[0]+"?metrics=1&chapter=Nursing-Foundations")
    expect(other.locator("#metrics-totals [data-category=videos]")).to_be_visible(timeout=30000)
    other.evaluate("id=>setVideoDone(id,true)",vid)
    expect(page.locator("#progress-status")).to_have_text("1 linked videos")
    page.locator("#progress-filter").select_option("pending")
    expect(page.locator("#progress-status")).to_have_text(f"{total-1} linked videos")
    other.evaluate("id=>setVideoDone(id,false)",vid)
    expect(page.locator("#progress-status")).to_have_text(f"{total} linked videos")
    other.close()
    # URL-backed video preferences survive reload and do not touch learner storage.
    saved_storage=page.evaluate("()=>Object.fromEntries(Object.entries(localStorage))")
    assert "kind=videos" in page.url and "videoStatus=pending" in page.url and "chapter=Nursing-Foundations" in page.url
    restored=page.context.new_page()
    restored.goto(page.url)
    expect(restored.locator("#progress-status")).to_have_text(f"{total} linked videos",timeout=30000)
    expect(restored.locator("#progress-chapter")).to_have_value("Nursing-Foundations")
    expect(restored.locator("#progress-kind")).to_have_value("videos")
    expect(restored.locator("#progress-filter")).to_have_value("pending")
    restored.reload()
    expect(restored.locator("#progress-filter")).to_have_value("pending",timeout=30000)
    expect(restored.locator("#progress-status")).to_have_text(f"{total} linked videos")
    expect(restored.locator(".progress-video-summary [data-pending-videos]")).to_have_attribute("href","./?progress=1&kind=videos&videoStatus=pending&chapter=Nursing-Foundations")
    restored.close()
    assert page.evaluate("()=>Object.fromEntries(Object.entries(localStorage))")==saved_storage
    page.locator("#progress-filter").select_option("")
    assert "videoStatus=all" in page.url
    page.locator("#progress-chapter").select_option(original_chapter)
    page.locator("#progress-kind").select_option("")
    expect(page.locator("#progress-filter option[value=active]")).to_have_text("In progress")
    assert "videoStatus=" not in page.url and "kind=videos" not in page.url
    if not originally_open: toggle.click()
    card=page.locator('.completion-chapter[data-chapter="Nursing-Foundations"]')
    if card.get_attribute("open") is None: card.locator(":scope > summary").click()
    group=card.locator('.completion-category[data-kind="mcq"]')
    if group.get_attribute("open") is None: group.locator(":scope > summary").click()
    expect(group.locator(":scope > .completion-resources > :first-child")).to_have_class("progress-video-folder")
    expect(group.locator(".video-resource-divider")).to_have_text("Practice questions")
    resource=group.locator(".completion-resource").first
    expect(resource.locator(".completion-resource-meta [data-role=status]")).to_be_visible()
    expect(resource.locator(".completion-resource-title .progress-inventory-label")).to_be_visible()
    expect(card.locator(":scope > summary [data-kind=priority-most]")).to_be_visible()
    expect(card.locator(":scope > summary [data-role=priority]")).to_have_text("Most important")
    assert page.evaluate("""()=>Object.keys(chapterStudyPriority).length===36&&Object.values(priorityNames).sort().join("|")==="Basic|Important|Most important|Very important" """)
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth+2")
    # Reset the filter-driven lazy view after inspecting the mixed folder.
    # Subsequent tests must still verify genuinely unopened resource groups.
    if toggle.get_attribute("aria-expanded")!="true": toggle.click()
    page.locator("#progress-kind").select_option("videos")
    page.locator("#progress-kind").select_option("")
    if not originally_open: toggle.click()
    expect(page.locator(".completion-category[open]")).to_have_count(0)
    expect(page.locator(".completion-resource")).to_have_count(0)
    print("Polished YouTube folders, direct links, compact question cards and priority badges passed.",flush=True)

def verify_mission_goal(page, inventory):
    goal=inventory["missionGoal"]
    active=sum(inventory["totals"][k] for k in ("mcq","mock","pyq","imported","embedded"))
    records=[r for c in inventory["chapters"] for r in c["records"]]
    scoreable=sum(r["scoreable"] for r in records)
    parser_keys=len(set(k for r in records for k in r["questionKeys"]))
    distinct=goal["distinctStems"]
    assert goal["targetQuestions"]==48000 and goal["activeSlots"]==active
    assert goal["scoreableOccurrences"]==scoreable and goal["distinctParserKeys"]==parser_keys
    assert 0<=distinct<=scoreable<=active
    assert goal["remainingQuestions"]==max(0,48000-distinct)
    assert abs(goal["completionPercent"]-distinct*100/48000)<=0.0050001
    section=page.locator("#mission-goal")
    expect(section).to_have_count(1)
    expect(section).to_be_visible()
    expected_text=page.evaluate("(g)=>[g.distinctStems,g.targetQuestions,g.completionPercent,g.remainingQuestions].map(n=>n.toLocaleString('en-IN'))",goal)
    expect(section.locator("p")).to_have_text(f"{expected_text[0]} / {expected_text[1]} distinct scoreable stems · {expected_text[2]}% · {expected_text[3]} remaining")
    meter=section.locator("progress")
    assert meter.evaluate("e=>[e.max,e.value]")==[48000,min(distinct,48000)]
    expect(page.locator("#metrics-totals .metric-tile")).to_have_count(7)


def expand_chapter(page, kind="metric"):
    card=page.locator(".metric-chapter" if kind=="metric" else ".completion-chapter").first
    expect(card).to_be_visible(timeout=30000)
    if card.get_attribute("open") is None:
        card.locator(":scope > summary").click()
    return card

def expand_folders(page, kind="metric", only=None):
    card=expand_chapter(page,kind)
    groups=card.locator(".metric-category" if kind=="metric" else ".completion-category")
    expect(groups.first).to_be_visible()
    for group in groups.all():
        if only is None or group.get_attribute("data-kind")==only:
            if group.get_attribute("open") is None:
                group.locator(":scope > summary").click()
    return card

with sync_playwright() as p:
    api=p.request.new_context(timeout=30000)
    for filename,wanted in [("study-metrics.json",expected),("source-audit.json",audit),("title-audit.json",json.loads((site/"title-audit.json").read_text(encoding="utf-8")))]:
        for attempt in range(8):
            try:
                response=api.get(urljoin(base,filename)+"?build="+commit,headers={"Cache-Control":"no-cache"})
                if response.ok and response.json()==wanted:
                    break
            except Exception:
                pass
            time.sleep(4)
        else:
            raise AssertionError("Published JSON does not exactly match deployment snapshot: "+filename)
        print("Published JSON exact readback:",filename,flush=True)
    # Compare public versioned assets with the exact checked-out deployment bytes.
    asset_versions=checkout_asset_versions((site/"index.html").read_text(encoding="utf-8"))
    print("Expected checkout asset versions:",json.dumps(asset_versions,sort_keys=True),flush=True)
    for filename,version in asset_versions.items():
        response=api.get(urljoin(base,filename)+"?v="+version+"&build="+commit,headers={"Cache-Control":"no-cache"})
        assert response.ok and response.body()==(site/filename).read_bytes(), f"Published asset differs: {filename}"
        print("Published versioned asset exact readback:",filename,flush=True)
    # Verify served chapter sources, not just the metadata or a mocked raw response.
    for source in ("Chapters/NORCET-Full-Chapter-Index.md", "Chapters/Respiratory-System/MCQs/Day-01-Complete-Respiratory-Anatomy-Physiology.md", "Chapters/Neurological-System/README.md", "Chapters/Pharmacology/README.md"):
        response=api.get(urljoin(base,"source-cache/"+source)+"?build="+commit,headers={"Cache-Control":"no-cache"})
        assert response.ok and response.body()==(site.parent/source).read_bytes(), "Published chapter source differs: "+source
        print("Published chapter source exact readback:",source,flush=True)
    # Verify the generated presentation index was published from the same parser
    # snapshot, without adding answer keys or a second scoring identity.
    response=api.get(urljoin(base,"question-index/manifest.json")+"?build="+commit,headers={"Cache-Control":"no-cache"})
    assert response.ok, "Question presentation manifest missing"
    manifest=response.json()
    assert manifest["schema"]==1 and manifest["sourceCommit"]==commit
    assert {m["id"] for m in manifest["chapters"]}=={c["id"] for c in expected["chapters"]}
    for m in manifest["chapters"]:
        c=next(c for c in expected["chapters"] if c["id"]==m["id"])
        for kind in ("mcq","pyq"):
            records=[r for r in c["records"] if r["category"]==kind or kind=="mcq" and r["category"]!="pyq" and expected["resources"][r["path"]]["type"]=="Mixed theory and MCQ practice"]
            slots=sum(r["slots"] for r in records);scoreable=sum(r["scoreable"] for r in records)
            assert m["summary"][kind]=={"banks":len(records),"slots":slots,"scoreable":scoreable,"sourceOnlySlots":max(0,slots-scoreable)}, (m["id"],kind)
    response=api.get(urljoin(base,"question-index/Nursing-Foundations.json")+"?build="+commit,headers={"Cache-Control":"no-cache"})
    assert response.ok
    section_index=response.json()
    assert section_index["sourceCommit"]==commit and section_index["chapter"]=="Nursing-Foundations"
    original={r["path"]:r for r in chapter["records"]}
    for records in section_index["sections"].values():
        for indexed in records:
            r=original[indexed["path"]]
            assert indexed["signature"]==r["signature"]
            assert [q["fingerprint"] for q in indexed["questions"]]==r["questionKeys"]
            assert all(set(q)=={"id","fingerprint","position","stem","topic","difficulty"} for q in indexed["questions"])
    print("Published question presentation manifest and exact Foundation fingerprints passed",flush=True)
    api.dispose()
    browser=p.chromium.launch()
    for width,height in [(1440,900),(390,844)]:
        ctx=browser.new_context(viewport={"width":width,"height":height},is_mobile=width<600,has_touch=width<600,reduced_motion="reduce")
        ctx.route("https://raw.githubusercontent.com/**/*.md", lambda route: route.abort())
        page=ctx.new_page()
        def go(params):
            page.goto(base+"?"+urlencode({**params,"build":commit}),wait_until="domcontentloaded")
        def ready():
            expect(page.locator("#status")).to_have_text(__import__("re").compile(r"^Live source"),timeout=30000)
        def fit():
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth+2"),"Horizontal overflow"
        # Dedicated personal routes; existing storage and Home panels remain intact.
        personal = ctx.new_page()
        personal.goto(base + "?saved=1")
        # First-paint guard must work even before deferred app initialization.
        # A new visitor gets light mode even with a dark operating-system preference.
        personal.emulate_media(color_scheme="dark")
        personal.evaluate("localStorage.removeItem('nursing-theme')")
        personal.route("**/app.js?*", lambda route: route.abort())
        personal.goto(base + "?saved=1")
        expect(personal.locator("html")).to_have_attribute("data-theme","light")
        assert personal.evaluate("getComputedStyle(document.documentElement).backgroundColor === 'rgb(243, 244, 246)'")
        personal.unroute("**/app.js?*")
        personal.goto(base + "?saved=1")
        expect(personal.locator("#saved-page")).to_be_visible(timeout=30000)
        expect(personal.locator("html")).to_have_attribute("data-theme","light")
        personal.evaluate("localStorage.setItem('nursing-theme','dark')")
        personal.route("**/app.js?*", lambda route: route.abort())
        personal.goto(base + "?resume=1")
        expect(personal.locator("html")).to_have_attribute("data-theme","dark")
        expect(personal.locator("html")).to_have_attribute("data-initial-page","inner")
        expect(personal.locator("#home")).to_be_hidden()
        assert personal.evaluate("getComputedStyle(document.documentElement).backgroundColor === 'rgb(20, 23, 29)'")
        personal.unroute("**/app.js?*")
        personal.evaluate("localStorage.removeItem('nursing-theme')")
        personal.emulate_media(color_scheme="light")
        personal.goto(base + "?saved=1")
        expect(personal.locator("#saved-page")).to_be_visible(timeout=30000)
        expect(personal.locator("#home")).to_be_hidden()
        expect(personal.locator("#marks .empty-state")).to_be_visible()
        personal.evaluate("""()=>localStorage.setItem('nursing-marks-v1',JSON.stringify([{path:'Chapters/Cardiovascular-System/MCQs/Cardiovascular-Additional-Clinical-MCQs-56.md',stem:'A patient has a stroke volume of 42 mL and a heart rate of 110/min. What is the estimated cardiac output?'}]))""")
        personal.goto(base + "#bookmarks")
        expect(personal.locator("#saved-page")).to_be_visible(timeout=30000)
        expect(personal.locator("#home")).to_be_hidden()
        assert personal.evaluate("new URL(location.href).searchParams.get('saved')==='1' && !location.hash")
        expect(personal.locator("#marks .saved-stem")).to_contain_text("estimated cardiac output?")
        expect(personal.locator("#marks .saved-chapter")).to_have_text("Cardiovascular System")
        expect(personal.locator("#marks .saved-practice-link")).to_be_visible()
        expect(personal.locator("#marks .mark-row button")).to_be_visible()
        assert personal.locator("#marks .saved-practice-link").get_attribute("href").endswith("&session=saved")
        assert personal.evaluate("document.documentElement.scrollWidth <= window.innerWidth+2")
        personal.evaluate("localStorage.removeItem('nursing-marks-v1')")
        personal.evaluate("localStorage.setItem('nursing-last','Chapters/Respiratory-System/README.md')")
        personal.goto(base + "?resume=1")
        expect(personal.locator("#resume-page")).to_be_visible(timeout=30000)
        expect(personal.locator("#home")).to_be_hidden()
        assert personal.evaluate("document.documentElement.scrollWidth <= window.innerWidth+2")
        expect(personal.locator("#recent .recent-card").first).to_be_visible(timeout=30000)
        assert "Respiratory-System" in personal.locator("#recent .recent-card").first.get_attribute("href")
        assert personal.locator("#recent").evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(\' \').length===1"), "Resume should keep a compact reading list"
        assert personal.locator("#recent .recent-card").first.evaluate("e=>e.getBoundingClientRect().height<=170 && e.scrollWidth<=e.clientWidth+2"), "Resume card should fit its compact row"
        personal.evaluate("localStorage.removeItem('nursing-last')")
        personal.close()
        page.goto(base+"?build="+commit)
        expect(page.locator("#daily-study .daily-action").first).to_be_visible(timeout=30000)
        verify_daily_palette(page)
        assert page.locator(".hero").evaluate("e=>getComputedStyle(e).animationName==='none'")
        assert page.locator("#theme").evaluate("e=>getComputedStyle(e).webkitTapHighlightColor==='rgba(0, 0, 0, 0)'")
        assert page.locator(".topbar nav > a, .topbar nav > details > summary").all_text_contents() == ["Home", "Library", "My Progress", "Metrics", "More"]
        expect(page.locator("#library")).to_be_hidden()
        expect(page.locator("#home #library")).to_have_count(0)
        expect(page.locator("#chapters .chapter")).to_have_count(0)
        for panel_id in ("#performance-panel","#daily-panel"):
            expect(page.locator(panel_id)).to_have_attribute("open","")
        for panel_id in ("#recent-panel","#saved-panel"):
            expect(page.locator(panel_id)).not_to_have_attribute("open","")
            expect(page.locator(panel_id+" > .study-panel-body")).to_be_hidden()
        expect(page.locator(".daily-help")).to_have_count(0)
        for filename,version in asset_versions.items():
            assert page.evaluate("""([name,version])=>[...document.querySelectorAll('script[src],link[rel=stylesheet],link[rel=icon]')].some(e=>{const u=new URL(e.src||e.href);return u.pathname.endsWith('/'+name)&&u.searchParams.get('v')===version})""",[filename,version]), f"Wrong live asset version: {filename}"
        expect(page.locator(".daily-progress-label strong")).to_have_text("0 / 50 MCQs")
        expect(page.locator(".study-day")).to_have_count(7)
        expect(page.locator(".study-day-date")).to_have_count(7)
        assert page.locator(".study-day").evaluate_all("els=>els.map(e=>e.dataset.day).join()===Array.from({length:7},(_,i)=>offsetDay(localDay(),-i)).join()")
        expect(page.locator("#welcome-date")).to_have_text(__import__("re").compile(r"\d{4}"))
        expect(page.locator(".topbar .github-link")).to_have_count(0)
        expect(page.locator(".daily-target strong")).to_have_text("50 MCQs")
        expect(page.locator(".daily-total strong")).to_have_text("0 MCQs")
        expect(page.locator(".daily-goal-select select")).to_have_count(0)
        expect(page.locator("#home-link")).to_have_attribute("aria-current","page")
        expect(page.locator("#library-overview")).to_be_hidden()
        expect(page.locator("#home #library-overview")).to_have_count(0)
        expect(page.locator("#performance-panel")).to_have_attribute("open","")
        expect(page.locator(".performance-period")).to_have_count(3)
        verify_ambient_cards(page,".performance-period",3)
        assert page.locator(".performance-period").evaluate_all("""cards=>{const labels=['Accuracy','Correct','Incorrect','Unanswered'];const rows=cards.map(c=>[...c.querySelectorAll('.period-badge')]);return cards.length===3&&rows.every(r=>r.map(x=>x.querySelector('.period-badge-label').textContent).join('|')===labels.join('|'))&&rows[0].every((x,i)=>rows.every(r=>Math.abs(r[i].getBoundingClientRect().top-x.getBoundingClientRect().top)<2&&Math.abs(r[i].getBoundingClientRect().height-x.getBoundingClientRect().height)<2&&getComputedStyle(r[i]).backgroundColor===getComputedStyle(x).backgroundColor))}""")
        expect(page.locator(".performance-detail")).to_have_count(0)
        expect(page.locator(".performance-period[data-period=daily] .period-accuracy .period-badge-value")).to_have_text("—")
        assert page.locator(".hero").bounding_box()["height"]<=(300 if width<600 else 240)
        assert page.locator("#performance-panel").bounding_box()["y"]>page.locator("#daily-study").bounding_box()["y"]
        assert page.evaluate("()=>{const a=document.querySelector('#performance-panel'),b=document.querySelector('#daily-panel'),w=document.querySelector('#weak-topics-panel'),h=document.querySelector('#test-history-panel');return b.nextElementSibling===a&&!!(a.compareDocumentPosition(w)&Node.DOCUMENT_POSITION_FOLLOWING)&&!!(w.compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING)}")
        expect(page.locator(".daily-week-details")).to_have_attribute("open","")
        expect(page.locator(".study-day.today")).to_be_visible()
        expect(page.locator(".week-highlights .week-highlight")).to_have_count(3)
        verify_ambient_cards(page,".week-highlights .week-highlight",3)
        expect(page.locator(".week-summary-title")).to_have_text("Last 7 days")
        expect(page.locator(".week-breakdown-title")).to_have_text("Day-by-day activity")
        expect(page.locator(".study-week .study-day")).to_have_count(7)
        for theme in ("light","dark"):
            previous=page.evaluate("document.documentElement.dataset.theme")
            try:
                page.evaluate("theme=>document.documentElement.dataset.theme=theme",theme)
                assert page.locator(".study-week .study-day, .daily-target, .daily-progress, .daily-week-total").evaluate_all("els=>els.every(e=>parseFloat(getComputedStyle(e).borderTopWidth)<=1)")
                assert page.locator(".study-week .study-day").evaluate_all("els=>els.every(e=>getComputedStyle(e).backgroundImage==='none'&&getComputedStyle(e).boxShadow==='none')")
                assert page.locator(".week-highlight").first.evaluate("e=>getComputedStyle(e).backgroundImage==='none'")
            finally:
                page.evaluate("theme=>document.documentElement.dataset.theme=theme",previous)
        expect(page.locator(".week-summary-days")).to_contain_text("/ 7 days studied")
        expect(page.locator(".week-summary-count")).to_contain_text("MCQs studied")
        period_height=page.locator(".performance-periods").bounding_box()["height"]
        print("V12.10 measured performance grid height:",period_height,page.locator(".performance-period").evaluate_all("els=>els.map(e=>({height:e.getBoundingClientRect().height,width:e.getBoundingClientRect().width,display:getComputedStyle(e).display,badges:[...e.querySelectorAll('.period-badge')].map(b=>({height:b.getBoundingClientRect().height,text:b.innerText}))}))"),flush=True)
        assert period_height<=280, f"Performance grid height {period_height} exceeds 280px"
        assert page.locator("#home-performance").evaluate("e=>!e.innerText.toLowerCase().includes('graded')")
        assert page.locator(".daily-week-details").evaluate("e=>!e.innerText.toLowerCase().includes('graded') && e.scrollWidth<=e.clientWidth+2")
        expect(page.locator(".study-day.no-activity .week-idle-label").first).to_be_visible()
        expect(page.locator(".study-day.today .week-outcome")).to_have_count(4)
        page.locator(".daily-week-details>summary").click()
        expect(page.locator(".study-day.today")).to_be_hidden()
        page.locator(".daily-week-details>summary").click()
        expect(page.locator(".study-day.today")).to_be_visible()
        print(f"V11.7 compact live overview and weekly disclosure passed at {width}x{height}.",flush=True)
        totals=expected["totals"]
        kinds=("mcq","mock","pyq","imported","embedded")
        total_label=page.evaluate("(n)=>n.toLocaleString('en-IN')",sum(totals[k] for k in kinds))
        expect(page.locator("#home-question-inventory")).to_have_count(0)
        page.locator("#library-link").click()
        expect(page.locator("#library #library-overview")).to_be_visible()
        expect(page.locator("#mcq-total")).to_have_text(total_label)
        for kind in kinds:
            expect(page.locator("#question-count-"+kind)).to_have_text(page.evaluate("(n)=>n.toLocaleString('en-IN')",totals[kind]))
        expect(page.locator("#question-breakdown")).to_be_visible()
        expect(page.locator("#question-breakdown")).not_to_contain_text("practice slots")
        assert page.locator(".stats").bounding_box()["height"]<=(255 if width<600 else 110)
        expect(page.locator("#library .library-toolbar h1")).to_have_text("Chapters")
        expect(page.locator("#chapters .chapter").first).to_be_visible(timeout=30000)
        assert page.locator("#chapters .chapter-card, #chapters .chapter-links a").evaluate_all("els=>els.length>0&&els.every(e=>parseFloat(getComputedStyle(e).borderTopWidth)<=1)")
        expect(page.locator("#home")).to_be_hidden()
        expect(page.locator("#library-link")).to_have_attribute("aria-current","page")
        assert "?library=1" in page.url
        page.goto(base+"?build="+commit+"#library")
        expect(page.locator("#chapters .chapter").first).to_be_visible(timeout=30000)
        expect(page.locator("#home")).to_be_hidden()
        assert "library=1" in page.url and not page.url.endswith("#library")
        assert page.locator("#library .library-toolbar .panel-icon").evaluate_all("els=>els.every(e=>e.getBoundingClientRect().width>=44&&e.getBoundingClientRect().height>=44)")
        print(f"V12.5 live dedicated Library and expanded Home passed at {width}x{height}.",flush=True)
        if width<600:
            expect(page.locator("#library-filters")).to_be_hidden()
            assert page.locator(".library-toolbar").bounding_box()["height"]<=60
            page.locator("#library-panel-toggle").click()
            expect(page.locator("#library-results")).to_be_hidden()
            page.locator("#library-search-toggle").click()
            expect(page.locator("#library-results")).to_be_visible()
            expect(page.locator("#library-filters")).to_be_visible()
        if page.locator("#library-filters").is_hidden():
            page.locator("#library-search-toggle").click()
        expect(page.locator(".chapter-card-details[open]")).to_have_count(0)
        page.locator("#search").fill("no matching chapter xyz")
        expect(page.locator("#chapters .empty-state")).to_be_visible()
        page.locator("#clear-library").click()
        expect(page.locator("#chapters .chapter").first).to_be_visible()
        fit()
        # Library entry point: counts and controls must be reachable without using Progress first.
        respiratory=page.locator(".chapter-card").filter(has=page.locator(".chapter strong",has_text="Respiratory System"))
        expect(respiratory.locator(".chapter .resource-question-count")).to_contain_text("MCQs")
        for section in ("MCQs","Concepts","Mock-Tests","Previous-Year-Questions"):
            expect(respiratory.locator(f".primary-chapter-links a[data-study-section='{section}']")).to_be_visible()
        if respiratory.locator(".chapter-card-details").get_attribute("open") is None:
            respiratory.locator(".chapter-card-details > summary").click()
        expect(respiratory.locator(".chapter-card-progress")).to_be_visible()
        library_ids=page.locator(".chapter-card .chapter").evaluate_all("els=>els.map(e=>new URL(e.href).searchParams.get('doc').split('/')[1])")
        assert len(library_ids)==len(set(library_ids)) and set(library_ids)=={c["id"] for c in expected["chapters"]}
        expect(page.locator("#chapter-total")).to_have_text(str(len(library_ids)))
        assert page.locator(".hero-copy").evaluate("e=>getComputedStyle(e).animationName")=="none"
        assert page.locator("#welcome-date").evaluate("e=>e.dateTime===localDay()")
        print(f"V11.5 exact complete chapter inventory and reduced-motion welcome passed at {width}x{height}.",flush=True)
        theory_all=[p for p,m in expected["resources"].items() if m["type"]=="Theory" and not m["draft"]]
        expect(page.locator("#theory-total")).to_have_text(str(len(theory_all)))
        for c in page.locator(".chapter-card .chapter").evaluate_all("""els=>els.map(e=>({id:new URL(e.href).searchParams.get('doc').split('/')[1],text:e.querySelector('.study-tag[data-role=theory-count]')?.textContent,video:e.querySelector('.study-tag[data-kind=video-theory]')?.textContent}))"""):
            n=sum(p.startswith("Chapters/"+c["id"]+"/") for p in theory_all)
            v=len({v["id"] for v in expected["videoCatalog"].get(c["id"],[]) if v["kind"]=="theory"})
            if not n and v:
                assert not c.get("text"),c
            else:
                assert c["text"]==f"{n} theory topic{'s' if n!=1 else ''} · 0 done",c
            if v:
                assert c["video"]==f"{v} YouTube theory lecture{'s' if v!=1 else ''}",c
        expect(respiratory.locator(".chapter-links a[data-study-section=Concepts] .study-tag[data-kind=theory]")).to_be_visible()
        resp=next(c for c in expected["chapters"] if c["id"]=="Respiratory-System")
        resp_mocks=[f for f in resp["records"] if f["category"]=="mock" and expected["resources"][f["path"]]["type"]=="Mock test" and not expected["resources"][f["path"]]["draft"]]
        expect(respiratory.locator(".chapter .study-tag[data-kind=mock]")).to_have_text(f"{len(resp_mocks)} mock tests · {sum(f['slots'] for f in resp_mocks):,} questions")
        # Check every displayed Library chapter against the actual deployment inventory.
        actual=page.locator(".chapter-card .chapter").evaluate_all("""els=>els.map(e=>({id:new URL(e.href).searchParams.get('doc').split('/')[1],text:e.querySelector('.study-tag[data-kind=mock]')?.textContent||''}))""")
        for item in actual:
            c=next(c for c in expected["chapters"] if c["id"]==item["id"])
            m=[f for f in c["records"] if f["category"]=="mock" and expected["resources"][f["path"]]["type"]=="Mock test" and not expected["resources"][f["path"]]["draft"]]
            q=sum(f["slots"] for f in m)
            assert item["text"]==f"{len(m)} mock test{'s' if len(m)!=1 else ''} · {q:,} question{'s' if q!=1 else ''}",item
        respiratory.get_by_role("link",name="Respiratory System MCQs",exact=True).click()
        ready()
        sample="Chapters/Respiratory-System/MCQs/Day-01-Complete-Respiratory-Anatomy-Physiology.md"
        bank=page.locator(".tracked-resource-card").filter(has=page.locator(".file-card strong",has_text="Day 1 — Respiratory Anatomy & Physiology")).first
        expect(bank.locator(".file-count")).to_have_text("44 questions")
        expect(bank.locator(".study-tag[data-role=type]")).to_have_text("MCQ practice")
        expect(bank.locator(".study-tag[data-role=status]")).to_have_text("Not started")
        bank.locator("input[type=checkbox]").check()
        expect(bank.locator(".study-tag[data-role=status]")).to_have_text("Completed")
        expect(bank.locator(".tracked-resource-line strong")).to_have_text("100%")
        assert page.evaluate("(p)=>loadCompletion()[p].slots",sample)==44
        # Marks from any study list must count toward the daily home goal immediately.
        page.goto(base+"?build="+commit)
        expect(page.locator(".daily-progress-label strong")).to_have_text("44 / 50 MCQs",timeout=30000)
        expect(page.locator(".daily-count-breakdown")).to_contain_text("0 answered here")
        expect(page.locator(".daily-count-breakdown")).to_contain_text("44 more marked done")
        expect(page.locator(".study-day.today strong")).to_have_text("44")
        expect(page.locator("#daily-study h2")).to_have_text("Almost there!")
        expect(page.locator(".daily-progress-label")).to_contain_text("6 remaining")
        expect(page.locator(".daily-total strong")).to_have_text("44 MCQs")
        # Marked completion and an actual answer in the same bank do not count twice.
        go({"doc":sample})
        ready()
        expect(page.locator("#content .difficulty-label[data-level=easy]").first).to_be_visible()
        expect(page.get_by_role("button",name="Start timed practice")).to_have_attribute("data-ui-icon","timer")
        assert page.get_by_role("button",name="Start timed practice").bounding_box()["height"]>=44
        page.get_by_role("button",name="Learn with instant feedback").click()
        page.locator("input[name=learn-choice][value=B]").check()
        page.get_by_role("button",name="Check answer").click()
        page.once("dialog",lambda d:d.accept())
        page.get_by_role("button",name="Exit learning").click()
        page.goto(base+"?build="+commit)
        expect(page.locator(".daily-progress-label strong")).to_have_text("44 / 50 MCQs",timeout=30000)
        expect(page.locator(".daily-count-breakdown")).to_contain_text("1 answered here")
        expect(page.locator(".daily-count-breakdown")).to_contain_text("43 more marked done")
        # Home recent cards are navigation-only; full completion controls remain on Resume.
        if page.locator("#recent-panel").get_attribute("open") is None:
            page.locator("#recent-panel > summary").click()
        expect(page.locator("#recent .recent-card").first).to_be_visible()
        expect(page.locator("#home .recent-entry input, #home .recent-labels")).to_have_count(0)
        go({"resume":"1"})
        expect(page.locator("#resume-page")).to_be_visible()
        expect(page.locator("#recent-panel .personal-preview-link")).to_have_count(0)
        expect(page.locator("#resume-page [data-pending-videos], #recent .resource-question-count")).to_have_count(0)
        recent=page.locator("#recent .tracked-resource-card").filter(has=page.locator("a[href*='Day-01-Complete-Respiratory-Anatomy-Physiology.md']")).first
        expect(recent.locator("input[type=checkbox]")).to_be_checked()
        recent.locator("input[type=checkbox]").uncheck()
        page.goto(base+"?build="+commit)
        expect(page.locator(".daily-progress-label strong")).to_have_text("1 / 50 MCQs")
        go({"resume":"1"})
        recent.locator("input[type=checkbox]").check()
        page.goto(base+"?build="+commit)
        expect(page.locator(".daily-progress-label strong")).to_have_text("44 / 50 MCQs")
        # Verify unmark/reset without corrupting the subsequent existing regression.
        go({"doc":sample.rsplit("/",1)[0]+"/"})
        ready()
        expect(bank.locator("input[type=checkbox]")).to_be_checked()

        page.reload()
        ready()
        expect(bank.locator("input[type=checkbox]")).to_be_checked()
        go({"doc":sample})
        ready()
        expect(page.locator("#reader-completion input")).to_be_checked()
        expect(page.locator(".quiz-bank-progress-line strong").last).to_have_text("100%")
        go({"progress":"1","chapter":"Respiratory-System"})
        expand_folders(page,"progress","mcq")
        metric=page.locator(".completion-resource").filter(has=page.locator(f'input[data-progress-path="{sample}"]')).first
        expect(metric.locator("input[type=checkbox]")).to_be_checked()
        page.once("dialog",lambda d:d.accept())
        metric.locator(".completion-reset").click()
        expect(metric.locator(".completion-question-label strong")).to_have_text("0% covered")
        page.goto(base+"?build="+commit)
        expect(page.locator(".daily-progress-label strong")).to_have_text("1 / 50 MCQs",timeout=30000)
        expect(page.locator(".daily-count-breakdown")).to_contain_text("0 more marked done")
        print(f"Daily manual mark, existing answer deduplication and reset verified at {width}x{height}.",flush=True)
        go({"doc":"Chapters/Respiratory-System/README.md"})
        ready()
        expect(page.locator(".resource-subtitle .resource-question-count")).to_contain_text("MCQs")
        expect(page.locator(".chapter-destination-list")).to_be_visible()
        expect(page.locator("#reader-sections-panel")).to_be_hidden()
        expect(page.locator("#content h1:visible")).to_have_count(0)
        page.locator(".chapter-topic-disclosure > summary").click()
        expect(page.locator(".compact-index input[type=search]")).to_be_hidden()
        page.locator(".compact-index .inline-search-toggle").click()
        page.locator(".compact-index input[type=search]").fill("Respiratory Anatomy")
        expect(page.locator(".index-resource-group[open]")).to_have_count(0)
        page.locator(".index-resource-group[data-kind=mcq]>summary").click()
        index=page.locator('.compact-index .index-resource-group[data-kind=mcq] .tracked-resource-card').filter(has=page.locator(f'input[data-progress-path="{sample}"]'))
        expect(index).to_have_count(1)
        expect(index).to_be_visible()
        expect(index.locator(".resource-question-count")).to_contain_text("44 MCQs")
        index.locator("input[type=checkbox]").check()
        expect(index.locator(".tracked-resource-line strong")).to_have_text("100%")
        index.locator("input[type=checkbox]").uncheck()
        expect(index.locator(".tracked-resource-line strong")).to_have_text("0%")
        fit()
        print(f"Library, directory, compact index, reader and Metrics synchronized completion controls and inventory counts passed at {width}x{height}.",flush=True)
        go({"progress":"1","chapter":chapter["id"]})
        expect(page.locator(".completion-stat").first).to_be_visible(timeout=30000)
        expect(page.locator("#progress-filter-toggle")).to_have_attribute("aria-expanded","false")
        expect(page.locator("#progress-filter-panel")).to_be_hidden()
        page.locator("#progress-filter-toggle").click()
        expect(page.locator("#progress-chapter")).to_be_visible()
        expect(page.locator(".completion-stat").first.locator("strong")).to_have_text("0%")
        expect(page.locator(".completion-chapter").first).not_to_have_attribute("open","")
        expand_chapter(page,"progress")
        verify_video_folders(page)
        # Restore the chapter view for the existing completion checks.
        expand_chapter(page,"progress")
        expect(page.locator(".completion-category[open]")).to_have_count(0)
        for section in ["theory","mcq","mock","pyq"]:
            expect(page.locator(f".completion-category[data-kind={section}]")).to_have_count(1)
        expect(page.locator(".completion-resource")).to_have_count(0)
        for kind in ("theory","mcq","mock","pyq"):
            group=page.locator(f".completion-category[data-kind={kind}]")
            summary=group.locator(":scope > summary")
            assert summary.bounding_box()["height"]>=44
            summary.click()
            expect(page.locator(".completion-category[open]")).to_have_count(1)
            expect(group.locator(".completion-resource").first).to_be_visible()
            assert group.locator(".completion-resource input").evaluate_all("(els,k)=>els.every(e=>studyFolderKind(progressCatalog.find(r=>r.path===e.dataset.progressPath)?.kind)===k)",kind)
            summary.click()
        page.locator("#progress-kind").select_option("mcq")
        expand_folders(page,"progress","mcq")
        expect(page.locator(".completion-category[data-kind=theory]")).to_have_count(0)
        first=page.locator(".completion-resource").first
        expect(first).to_be_visible()
        first.locator("input[type=checkbox]").check()
        expect(page.locator(".completion-resource").first.locator("input")).to_be_checked()
        expect(page.locator(".completion-resource").first.locator(".completion-question-label strong")).to_have_text("100% covered")
        page.reload()
        expect(page.locator(".completion-chapter").first).not_to_have_attribute("open","")
        expand_folders(page,"progress","mcq")
        expect(page.locator(".completion-resource input:checked").first).to_be_visible(timeout=30000)
        expect(page.locator("#progress-filter-toggle")).to_have_attribute("aria-expanded","false")
        expect(page.locator("#progress-filter-panel")).to_be_hidden()
        page.locator("#progress-filter-toggle").click()
        expect(page.locator("#progress-filter")).to_be_visible()
        page.locator("#progress-filter").select_option("done")
        expand_folders(page,"progress","mcq")
        expect(page.locator(".completion-resource")).to_have_count(1)
        page.once("dialog",lambda d:d.accept())
        page.locator(".completion-resource .completion-reset").click()
        expect(page.locator(".completion-resource")).to_have_count(0)
        expect(page.locator(".completion-stat").first.locator("strong")).to_have_text("0%")
        fit()
        page.locator("#progress-filter").select_option("")
        page.locator("#progress-kind").select_option("mock")
        expand_folders(page,"progress","mock")
        mock=page.locator(".completion-resource").first
        expect(mock).to_be_visible()
        mock.locator("input[type=checkbox]").check()
        expect(page.locator(".completion-resource input:checked").first).to_be_visible()
        page.once("dialog",lambda d:d.accept())
        page.get_by_role("button",name="Reset chapter progress",exact=True).click()
        expect(page.locator(".completion-resource input:checked")).to_have_count(0)
        print(f"Published completion tracker {width}x{height}: mark done, coverage, reload, filtering and reset passed.",flush=True)
        go({"metrics":"1","chapter":chapter["id"]})
        expect(page.locator("#metrics-totals .metric-tile")).to_have_count(7,timeout=30000)
        verify_ambient_cards(page,"#metrics-totals .metric-tile",7)
        verify_mission_goal(page,expected)
        expect(page.locator(".mock-draft-total")).to_have_count(0)
        expect(page.locator("#metrics-method")).to_have_count(0)
        expect(page.locator("#metrics-chapter")).to_have_value(chapter["id"])
        expect(page.locator("#metrics-list")).to_have_count(0)
        expect(page.locator(".metric-chapter")).to_have_count(0)
        expect(page.locator('#metrics-totals [data-category=mcq] strong')).to_have_text(page.evaluate("(n)=>n.toLocaleString('en-IN')",chapter["totals"]["mcq"]))
        expect(page.locator("#metrics-filter-panel")).to_be_hidden()
        page.locator("#metrics-filter-toggle").click()
        expect(page.locator("#metrics-chapter")).to_be_visible()
        page.locator("#metrics-chapter").select_option("")
        verify_mission_goal(page,expected)
        expect(page.locator('#metrics-totals [data-category=mcq] strong')).to_have_text(page.evaluate("(n)=>n.toLocaleString('en-IN')",expected["totals"]["mcq"]))
        page.locator("#metrics-chapter").select_option(chapter["id"])

        mocks=[f for f in chapter["records"] if f["category"]=="mock" and expected["resources"][f["path"]]["type"]=="Mock test" and not expected["resources"][f["path"]]["draft"]]
        theory=[p for p,m in expected["resources"].items() if p.startswith("Chapters/"+chapter["id"]+"/") and m["type"]=="Theory" and not m["draft"]]
        expected_values=page.evaluate("(values)=>values.map(n=>n.toLocaleString('en-IN'))",[len(theory),len({v["id"] for v in expected["videoCatalog"].get(chapter["id"],[])}),chapter["totals"]["mcq"],len(mocks),chapter["totals"]["pyq"],chapter["totals"]["imported"],chapter["totals"]["embedded"]])
        expect(page.locator(".mock-question-total")).to_have_text(f"{sum(f['slots'] for f in mocks):,} questions")
        assert page.locator(".metric-tile strong").all_text_contents()==expected_values
        assert page.locator("#study-history-year option").count()>=5
        go({"progress":"1","chapter":chapter["id"]})
        expect(page.locator(".progress-inventory .inventory-heading strong")).to_have_text(page.evaluate("(n)=>n.toLocaleString('en-IN')",sum(chapter["totals"][k] for k in kinds)))
        expect(page.locator(".inventory-note, .video-library-note")).to_have_count(0)
        expect(page.locator("#progress-summary")).not_to_contain_text("completion excludes drafts")
        expand_folders(page,"progress","theory")
        theory_cards=page.locator(".completion-category[data-kind=theory] .completion-resource")
        expect(theory_cards).to_have_count(len(theory))
        actual_theory=theory_cards.locator("a").evaluate_all("els=>els.map(e=>new URL(e.href).searchParams.get('doc'))")
        assert set(actual_theory)==set(theory)
        if theory:
            go({"doc":theory[0]})
            ready()
            if width<=600:
                page.locator("#reader-panel-toggle-0").click()
            expect(page.locator("#sections a[data-study-section=Concepts] [data-role=theory-count]")).to_be_visible()
            expect(page.locator("#resource-subtitle [data-role=theory-count]")).to_have_text("1 theory topic · 0 done")
            page.locator("#reader-completion input[type=checkbox]").check()
            expect(page.locator("#resource-subtitle [data-role=theory-count]")).to_have_text("1 theory topic · 1 done")
            page.locator("#reader-completion input[type=checkbox]").uncheck()
            go({"metrics":"1","chapter":chapter["id"]})
            expect(page.locator(".theory-metric-completed")).to_contain_text("0 completed")
        go({"metrics":"1","chapter":chapter["id"]})
        expect(page.locator(".theory-metric-completed")).to_contain_text("0 completed")
        print(f"Theory inventory, exact topic destinations and live completion count passed at {width}x{height}.",flush=True)

        assert page.locator(".metric-tile").first.evaluate("(e)=>getComputedStyle(e).animationName==='none'")
        fit()
        go({"doc":"Chapters/Nursing-Foundations/README.md"})
        ready()
        primary=page.locator(".chapter-destination-list")
        expect(primary).to_be_visible()
        for folder in ("MCQs","Concepts","Mock-Tests","Previous-Year-Questions"):
            expect(primary.locator(f"[data-study-section='{folder}']")).to_be_visible()
        expect(page.locator("#reader-sections-panel")).to_be_hidden()
        expect(page.locator(".chapter-topic-disclosure")).not_to_have_attribute("open","")
        page.locator(".chapter-topic-disclosure > summary").click()
        expect(page.locator(".compact-index")).to_be_visible()
        expect(page.locator(".index-resource-group[open]")).to_have_count(0)
        expect(page.locator(".outline-card")).not_to_have_attribute("open","")
        expect(page.locator("#original-index")).not_to_have_attribute("open","")
        for kind in ("theory","mcq","mock","pyq"):
            group=page.locator(f".index-resource-group[data-kind={kind}]")
            expect(group).to_have_count(1)
            summary=group.locator(":scope > summary")
            assert summary.bounding_box()["height"]>=44
            summary.click()
            expect(page.locator(".index-resource-group[open]")).to_have_count(1)
            expect(group.locator(".index-link-list")).to_be_visible()
            summary.click()
        outline_control="#reader-panel-toggle-1" if width<=600 else ".outline-card > summary"
        for selector in ("#original-index > summary",outline_control):
            assert page.locator(selector).bounding_box()["height"]>=44
        print(f"Published V11.8 closed and isolated folders and 44px targets passed at {width}x{height}.",flush=True)
        if width<600:
            expect(page.locator(".outline-card")).not_to_have_attribute("open","")
            page.locator("#reader-panel-toggle-1").click()
            expect(page.locator(".outline-card")).to_have_attribute("open","")
            page.locator("#reader-panel-toggle-1").click()
        page.locator("#original-index > summary").click()
        expect(page.locator("#original-index")).to_have_attribute("open","")
        assert page.locator("#original-index a[href]").count()>0
        fit()
        # Mixed source documents must appear in MCQ practice, not the Theory folder.
        mixed_prefix="Chapters/Cardiovascular-System/Concepts/"
        mixed_names=("Cardiovascular-System-Master-Guide.md","Extra-High-Yield-Concepts-and-MCQs.md")
        go({"doc":mixed_prefix})
        ready()
        for name in mixed_names:
            expect(page.locator(".file-card[href*='"+name+"']")).to_have_count(0)
        expect(page.locator(".file-card").first).to_be_visible()
        go({"doc":"Chapters/Cardiovascular-System/MCQs/"})
        ready()
        mcq=page.locator("#unified-mcq")
        expect(mcq.locator(".unified-pyq-card[data-mode=interactive]").first).to_be_visible()
        assert mcq.locator(".unified-pyq-card").count()<=12
        expect(mcq.locator(".unified-mcq-resources")).not_to_have_attribute("open","")
        mcq.locator(".unified-mcq-resources > summary").click()
        for name in mixed_names:
            expect(page.locator(".file-card[href*='"+name+"']")).to_be_visible()
        go({"doc":mixed_prefix+mixed_names[0]})
        ready()
        expect(page.locator("#reader-kind")).to_have_text("MCQ practice · includes theory notes")
        expect(page.locator("#reader-kind")).to_have_attribute("data-kind","mcq")
        expect(page.locator("#sections [aria-current=page]")).to_have_attribute("data-study-section","MCQs")
        expect(page.locator("#practice")).to_be_attached()
        expect(page.locator("#content h1")).to_contain_text("Cardiovascular System")
        assert page.evaluate("""async()=>{const d=await getMetrics();return Object.values(d.resources).every(m=>m.type!=='Theory'||!m.slots)}""")
        fit()
        go({"doc":"Chapters/Renal-and-Urinary-System/Concepts/Acute-Kidney-Injury.md"})
        ready()
        expect(page.locator("#practice")).to_have_count(0)
        expect(page.locator("#content h1")).to_be_visible()
        print("Mixed guides isolated from Theory; original reader path and interactive practice retained.",flush=True)
        # Published section isolation at both desktop and mobile viewports.
        for scoped_path,kind in [
            ("Chapters/Nursing-Foundations/Concepts/Nursing-Foundations-Topic-Coverage-Map.md","theory"),
            ("Chapters/Nursing-Foundations/MCQs/Nursing-Foundations-Topic-Wise-MCQ-Index.md","mcq"),
            ("Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-Test-Plan.md","mock"),
            ("Chapters/Nursing-Foundations/Previous-Year-Questions/Nursing-Foundations-Previous-Year-Questions-Index.md","pyq"),
            ("Chapters/Respiratory-System/External-Practice-MCQs/README.md","external"),
        ]:
            go({"doc":scoped_path})
            ready()
            expect(page.locator(".compact-index")).to_have_attribute("data-scope",kind)
            expect(page.locator(".index-resource-group")).to_have_count(1)
            expect(page.locator(".index-resource-group")).to_have_attribute("data-kind",kind)
            expect(page.locator("#original-index")).not_to_have_attribute("open","")
            group=page.locator(".index-resource-group")
            group.locator(":scope > summary").click()
            assert group.locator(".index-link-list a[href]").evaluate_all("(els,kind)=>els.every(a=>{const p=new URL(a.href).searchParams.get('doc');return p&&indexLinkKind(p,getResourceMeta(p))===kind})",kind), scoped_path
            if kind=="external":
                expect(group.locator(".index-link-list a[href*=Medical-Surgical-Test-01-Imported-60]")).to_be_visible()
            fit()
        go({"doc":"Chapters/Respiratory-System/Revision/"})
        ready()
        expect(page.locator(".file-card").first).to_be_visible()
        assert page.locator(".file-card").evaluate_all("(els)=>els.every(a=>new URL(a.href).searchParams.get('doc').includes('/Revision/'))")
        fit()
        print(f"Section-specific index isolation passed at {width}x{height}.",flush=True)
        # Published unified PYQ folder and exact original legacy source route.
        pyq_folder="Chapters/Nursing-Foundations/Previous-Year-Questions/"
        pyq_chapter=next(c for c in expected["chapters"] if c["id"]=="Nursing-Foundations")
        pyq_records=[r for r in pyq_chapter["records"] if r["category"]=="pyq"]
        go({"doc":pyq_folder})
        ready()
        unified=page.locator("#unified-pyq")
        expect(unified).to_be_visible()
        expect(unified).to_have_attribute("data-source-slots",str(sum(r["slots"] for r in pyq_records)))
        expect(unified).to_have_attribute("data-interactive",str(sum(r["scoreable"] for r in pyq_records)))
        unified.get_by_role("searchbox",name="Search previous year questions").fill("Cheyne")
        source=unified.locator('.unified-pyq-card[data-source-path$="03C-Respiration-Reported-Evidence.md"]').first
        expect(source).to_have_attribute("data-mode","source")
        expect(source.locator(".pyq-explanation")).not_to_have_attribute("open","")
        fit()
        go({"doc":pyq_folder+"01-Nursing-Process-Reported-Evidence.md"})
        ready()
        expect(page.locator(".unified-pyq-document-link")).to_be_visible()
        card=page.locator(".pyq-card").first
        expect(card.locator(".pyq-options li")).to_have_count(4)
        expect(card.locator(".pyq-exam-source a")).to_be_visible()
        explanation=card.locator(".pyq-explanation")
        expect(explanation).not_to_have_attribute("open","")
        explanation.locator("summary").first.click()
        expect(explanation.locator(".video-link").first).to_be_visible()
        assert explanation.evaluate("""d=>[...d.querySelectorAll('.pyq-source-links a')].every(link=>[...d.querySelectorAll('a')].some(original=>!original.closest('.pyq-source-links')&&original.href===link.href))""")
        fit()
        go({"doc":"Chapters/Respiratory-System/MCQs/Day-01-Complete-Respiratory-Anatomy-Physiology.md"})
        ready()
        expect(page.locator("#content h1").first).to_have_text("Day 1 — Respiratory Anatomy & Physiology")
        expect(page.locator(".practice-topic")).to_have_text("Day 1 — Respiratory Anatomy & Physiology")
        expect(page.locator(".quiz-config input[type=checkbox]")).to_be_checked()
        expect(page.locator(".mobile-bank-context")).not_to_have_attribute("open","")
        expect(page.locator(".bank-supporting-references")).not_to_have_attribute("open","")
        expect(page.locator(".bank-practice-table tr[data-reference-kind=\"MCQ practice video\"]").first).to_be_attached()
        page.get_by_role("button",name="Learn with instant feedback").click()
        page.locator("input[name=learn-choice][value=B]").check()
        page.get_by_role("button",name="Check answer").click()
        expect(page.locator(".learn-feedback")).to_contain_text("Nice work")
        assert page.locator(".learn-feedback").evaluate("(e)=>getComputedStyle(e).animationName==='none'")
        expect(page.locator(".original-explanation")).to_be_visible()
        assert page.locator(".explanation-body").text_content().strip()==page.evaluate("""async()=>{const q=parseBank(await read(new URLSearchParams(location.search).get('doc'))).items[0];const h=document.createElement('div');h.innerHTML=DOMPurify.sanitize(marked.parse(q.explanation,{gfm:true}),{ADD_TAGS:['details','summary'],FORBID_TAGS:['style','iframe','form'],FORBID_ATTR:['style','srcset']});return h.textContent.trim()}""")
        fit()
        assert page.evaluate("routineCount(loadRoutine())")==1
        page.goto(base+"?build="+commit)
        expect(page.locator(".daily-progress-label strong")).to_have_text("1 / 50 MCQs",timeout=30000)
        expect(page.locator(".daily-action.primary-daily")).to_be_visible()
        expect(page.locator(".study-day.today strong")).to_have_text("1")
        go({"progress":"1","chapter":"Respiratory-System"})
        expand_folders(page,"progress","mcq")
        expect(page.locator(".completion-resource").filter(has_text="Day 1 — Respiratory Anatomy & Physiology").filter(has_text="1 / 44 checked").first).to_be_visible(timeout=30000)
        fit()
        # Return to the real bank: existing coverage persists, opening alone does not increase it.
        sample="Chapters/Respiratory-System/MCQs/Day-01-Complete-Respiratory-Anatomy-Physiology.md"
        go({"doc":sample})
        ready()
        expect(page.locator(".quiz-bank-progress small")).to_contain_text("1 / 44 checked")
        expect(page.locator(".quiz-bank-progress-line strong").last).to_have_text("2.3%")
        expect(page.locator(".quiz-bank-progress-line strong").first).to_have_text("In progress")
        page.get_by_role("button",name="Continue remaining 43 questions").click()
        expect(page.locator(".question-meta h3")).to_have_text("Question 1 / 43")
        for j in range(43):
            page.locator("input[name=learn-choice][value=B]").check()
            page.get_by_role("button",name="Check answer").click()
            if j<42:
                page.get_by_role("button",name="Next question").click()
        expect(page.locator(".quiz-bank-progress-line strong").last).to_have_text("100%")
        expect(page.locator(".quiz-bank-progress small")).to_contain_text("44 / 44 checked")
        expect(page.locator(".quiz-bank-progress")).to_have_class(__import__("re").compile("is-completed"))
        expect(page.locator(".quiz-bank-progress-line strong").first).to_have_text("Completed")
        page.get_by_role("button",name="Finish learning").click()
        page.get_by_role("button",name="Back to study material").click()
        expect(page.locator("#reader-completion input")).to_be_checked()
        page.reload()
        ready()
        expect(page.locator(".quiz-bank-progress-line strong").last).to_have_text("100%")
        go({"progress":"1","chapter":"Respiratory-System"})
        page.locator("#progress-filter-toggle").click()
        page.locator("#progress-filter").select_option("done")
        expand_folders(page,"progress","mcq")
        expect(page.locator(".completion-resource")).to_have_count(1)
        expect(page.locator(".completion-resource .completion-question-label")).to_contain_text("44 / 44 checked")
        page.once("dialog",lambda d:d.accept())
        page.locator(".completion-resource .completion-reset").click()
        expect(page.locator(".completion-resource")).to_have_count(0)
        go({"doc":sample})
        ready()
        expect(page.locator(".quiz-bank-progress-line strong").last).to_have_text("0%")
        expect(page.locator(".quiz-bank-progress-line strong").first).to_have_text("Not started")
        # Submitted timed answers count, but tentative selections do not.
        page.get_by_role("button",name="Start timed practice").click()
        page.locator(".quiz-option input[value=B]").check()
        expect(page.locator(".quiz-bank-progress-line strong").last).to_have_text("0%")
        page.get_by_role("button",name="Submit test").click()
        page.get_by_role("button",name="Submit and see results").click()
        expect(page.locator(".quiz-bank-progress small")).to_contain_text("1 / 44 checked")
        assert page.evaluate("(p)=>Object.values(loadRoutine().outcomes[localDay()][p]).some(v=>v==='correct'||v==='incorrect')",sample)
        # All 44 were already checked today; a later partial submission must not erase earlier grades.
        assert page.evaluate("(p)=>Object.values(loadRoutine().outcomes[localDay()][p]).filter(v=>v==='skipped').length",sample)==0
        assert page.evaluate("()=>performanceStudyStats(loadRoutine()).daily.solved")==44
        # Independent empty browser storage verifies a genuine first-time partial timed submission.
        with browser.new_context(viewport={"width":width,"height":height},is_mobile=width<600,has_touch=width<600,reduced_motion="reduce") as fresh:
            probe=fresh.new_page()
            probe.goto(base+"?"+urlencode({"doc":sample,"build":commit}))
            expect(probe.locator("#status")).to_have_text(__import__("re").compile(r"^Live source"),timeout=30000)
            probe.get_by_role("button",name="Start timed practice").click()
            probe.locator(".quiz-option input[value=B]").check()
            probe.get_by_role("button",name="Submit test").click()
            probe.get_by_role("button",name="Submit and see results").click()
            assert probe.evaluate("()=>performanceStudyStats(loadRoutine()).daily.solved")==1
            assert probe.evaluate("()=>performanceStudyStats(loadRoutine()).daily.unanswered")==43
            probe.goto(base+"?build="+commit)
            expect(probe.locator(".performance-period[data-period=daily] strong")).to_have_text("1")
            expect(probe.locator(".performance-detail")).to_have_count(0)
            expect(probe.locator(".performance-period[data-period=daily] .period-wrong .period-badge-value")).to_have_text("0")
            expect(probe.locator(".performance-period[data-period=daily] .period-accuracy .period-badge-value")).to_have_text("100.0%")
            expect(probe.locator(".performance-period[data-period=daily] .period-correct .period-badge-value")).to_have_text("1 / 1")
            expect(probe.locator(".performance-period[data-period=daily] .period-skips .period-badge-sub")).to_have_text("97.7% skipped")
            assert probe.locator(".performance-period").evaluate_all("""cards=>{const labels=['Accuracy','Correct','Incorrect','Unanswered'];const rows=cards.map(c=>[...c.querySelectorAll('.period-badge')]);return cards.length===3&&rows.every(r=>r.map(x=>x.querySelector('.period-badge-label').textContent).join('|')===labels.join('|'))&&rows[0].every((x,i)=>rows.every(r=>Math.abs(r[i].getBoundingClientRect().top-x.getBoundingClientRect().top)<2&&Math.abs(r[i].getBoundingClientRect().height-x.getBoundingClientRect().height)<2&&getComputedStyle(r[i]).backgroundColor===getComputedStyle(x).backgroundColor))}""")
            expect(probe.locator(".performance-period[data-period=daily] .period-skips .period-badge-value")).to_have_text("43")
            expect(probe.locator(".daily-week-details")).to_have_attribute("open","")
            expect(probe.locator(".study-day.today .week-day-accuracy b")).to_have_text("100.0%")
            expect(probe.locator(".study-day.today .week-outcome[data-kind=unanswered] b")).to_have_text("43")
            assert probe.evaluate("document.documentElement.scrollWidth <= window.innerWidth+2")
        print(f"V12.7 published distinct daily answers, first-time skips and weighted accuracy passed at {width}x{height}.",flush=True)
        page.reload()
        expect(page.locator(".quiz-bank-progress small")).to_contain_text("1 / 44 checked",timeout=30000)
        # A wrong answer can be practised immediately, without waiting for the revision date.
        go({"doc":sample})
        ready()
        page.get_by_role("button",name="Learn with instant feedback").click()
        page.locator("input[name=learn-choice][value=A]").check()
        page.get_by_role("button",name="Check answer").click()
        page.once("dialog",lambda d:d.accept())
        page.get_by_role("button",name="Exit learning").click()
        page.get_by_role("button",name="Review mistakes (1)",exact=True).click()
        expect(page.locator(".question-meta h3")).to_have_text("Question 1 / 1")
        page.locator("input[name=learn-choice][value=B]").check()
        page.get_by_role("button",name="Check answer").click()
        page.get_by_role("button",name="Finish learning").click()
        expect(page.locator(".result-heading")).to_have_text("Mistake review complete!")
        page.get_by_role("button",name="Back to study material").click()
        expect(page.get_by_role("button",name="Review mistakes (1)",exact=True)).to_have_count(0)
        print("Immediate mistake review and removal after correct answer passed.",flush=True)
        # Real five-question practice: one correct, four wrong, then review the exact same set.
        page.get_by_role("button",name="Quick 5-question practice").click()
        chosen=page.evaluate("""async()=>{const p=new URLSearchParams(location.search).get('doc'),b=parseBank(await read(p));return quickItems(loadRoutine(),p,b.items,'quick').map(q=>q.key)}""")
        for i,key in enumerate(chosen):
            answer=key if i==0 else next(x for x in "ABCD" if x!=key)
            page.locator(f"input[name=learn-choice][value={answer}]").check()
            page.get_by_role("button",name="Check answer").click()
            page.get_by_role("button",name="Finish learning" if i==4 else "Next question").click()
        expect(page.locator(".learning-result .result-score strong")).to_have_text("1 / 5")
        expect(page.locator(".learning-result .result-score")).to_contain_text("20.0% correct")
        expect(page.locator(".learning-greeting")).to_contain_text("needs more practice")
        expect(page.locator(".learning-result")).to_have_attribute("data-performance","review")
        expect(page.locator(".learning-result.result-celebration")).to_have_count(0)
        expect(page.locator(".learning-result .study-celebration,.learning-result .study-confetti")).to_have_count(0)
        expect(page.locator(".learning-result-stats")).to_contain_text("Incorrect")
        page.locator(".learning-missed-review > summary").click()
        expect(page.locator(".learning-missed-review .review-card")).to_have_count(4)
        expect(page.locator(".learning-missed-review .original-explanation")).to_have_count(4)
        page.get_by_role("button",name="Practise mistakes (4)",exact=True).click()
        expect(page.locator(".question-meta h3")).to_have_text("Question 1 / 4")
        for i,key in enumerate(chosen[1:]):
            page.locator(f"input[name=learn-choice][value={key}]").check()
            page.get_by_role("button",name="Check answer").click()
            page.get_by_role("button",name="Finish learning" if i==3 else "Next question").click()
        expect(page.locator(".learning-result .result-score strong")).to_have_text("4 / 4")
        expect(page.locator(".learning-result .result-score")).to_contain_text("100.0% correct")
        expect(page.locator(".learning-greeting")).to_have_text("Hurrah! Perfect score!")
        expect(page.locator(".learning-result.result-celebration")).to_be_visible()
        expect(page.locator(".learning-result > .study-celebration")).to_have_attribute("aria-hidden","true")
        expect(page.locator(".learning-result > .study-confetti")).to_have_count(0)
        assert page.locator(".learning-result .result-check").evaluate("(e)=>getComputedStyle(e).animationName==='none'")
        fit()
        print(f"Performance-based learning score, low-score coaching, exact missed-answer retry and perfect-score reward passed at {width}x{height}.",flush=True)
        # Daily total includes multiple banks and keeps increasing after 50.
        go({"doc":"Chapters/Nursing-Foundations/MCQs/01-Nursing-Process-and-Clinical-Judgment-20-MCQs.md"})
        ready()
        page.locator("#reader-completion input[type=checkbox]").check()
        page.goto(base+"?build="+commit)
        expect(page.locator(".daily-target strong")).to_have_text("50 MCQs",timeout=30000)
        expect(page.locator(".daily-total strong")).to_have_text("64 MCQs")
        expect(page.locator(".daily-progress-label strong")).to_have_text("64 / 50 MCQs")
        expect(page.locator(".daily-progress-label")).to_contain_text("14 extra MCQs")
        expect(page.locator("#daily-study h2")).to_have_text("Hurrah! Goal exceeded!")
        expect(page.locator(".daily-congratulations .study-celebration")).to_be_visible()
        expect(page.locator(".daily-congratulations .study-confetti")).to_have_count(0)
        expect(page.locator(".daily-goal-status")).to_contain_text("128%")
        expect(page.locator(".study-day.today strong")).to_have_text("64")
        expect(page.locator(".daily-milestone[data-reached=true]")).to_have_count(4)
        fit()
        print(f"Fixed 50-MCQ goal, uncapped 64-question daily total, motivational milestones and mobile fit passed at {width}x{height}.",flush=True)
        # Page-wise polish: active navigation, filter reset, focus mode and reading preferences.
        go({"metrics":"1"})
        expect(page.locator("#metrics-link")).to_have_attribute("aria-current","page")
        expect(page.locator("#metrics-totals .metric-tile")).to_have_count(7,timeout=30000)
        verify_ambient_cards(page,"#metrics-totals .metric-tile",7)
        verify_mission_goal(page,expected)
        expect(page.locator(".metric-chapter")).to_have_count(0)
        expect(page.locator("#metrics-list")).to_have_count(0)
        expect(page.locator("#metrics-filter-panel")).to_be_hidden()
        page.locator("#metrics-filter-toggle").click()
        page.locator("#metrics-chapter").select_option("Respiratory-System")
        page.keyboard.press("Escape")
        expect(page.locator("#metrics-filter-panel")).to_be_hidden()
        expect(page.locator(".history-period")).to_have_count(3)
        assert page.locator(".history-periods").evaluate("e=>{const r=[...e.children].map(c=>c.getBoundingClientRect());return r.length===3&&Math.max(...r.map(x=>x.top))-Math.min(...r.map(x=>x.top))<2&&Math.max(...r.map(x=>x.width))-Math.min(...r.map(x=>x.width))<2}")
        verify_month_outcomes(page)
        print(f"V12.6 live alignment passed at {width}x{height}.",flush=True)
        print(f"V12.4 live Metrics filter and compact activity passed at {width}x{height}.",flush=True)
        fit()
        go({"progress":"1","chapter":"Respiratory-System"})
        expect(page.locator("#progress-link")).to_have_attribute("aria-current","page")
        filter_icon=page.locator("#progress-filter-toggle")
        expect(filter_icon).to_have_attribute("aria-expanded","false")
        expect(page.locator("#progress-filter-panel")).to_be_hidden()
        expect(page.locator("#progress-filter-panel>summary")).to_be_hidden()
        assert filter_icon.bounding_box()["width"]>=44
        assert filter_icon.bounding_box()["height"]>=44
        filter_icon.click()
        expect(page.locator("#progress-chapter")).to_have_value("Respiratory-System")
        for panel_id,inside in (("#progress-summary-panel","#progress-summary"),("#progress-filter-panel","#progress-search")):
            panel=page.locator(panel_id)
            summary=page.locator("#progress-filter-toggle") if panel_id=="#progress-filter-panel" else panel.locator(":scope > summary")
            assert summary.bounding_box()["height"]>=44
            summary.click()
            expect(page.locator(inside)).to_be_hidden()
            summary.click()
            expect(page.locator(inside)).to_be_visible()
            fit()
        page.locator("#progress-search").fill("no matching topic xyz")
        expect(page.locator("#progress-list .empty-state")).to_be_visible()
        filter_icon.click()
        expect(page.locator("#progress-filter-panel")).to_be_hidden()
        expect(page.locator("#progress-list .empty-state")).to_be_visible()
        filter_icon.click()
        expect(page.locator("#progress-search")).to_have_value("no matching topic xyz")
        print(f"V12.1 live compact progress filter and preserved selections passed at {width}x{height}.",flush=True)
        page.locator("#clear-progress").click()
        expect(page.locator("#progress-search")).to_have_value("")
        expect(page.locator("#progress-chapter")).to_have_value("")
        go({"doc":sample})
        ready()
        expect(page.locator("#library-link")).to_have_attribute("aria-current","page")
        if width<=600:
            for i,panel_id in enumerate(("#reader-sections-panel","#reader-outline-panel","#reading-tools-panel")):
                icon=page.locator(f"#reader-panel-toggle-{i}")
                expect(icon).to_have_attribute("aria-expanded","false")
                expect(page.locator(panel_id)).to_be_hidden()
                assert icon.bounding_box()["height"]>=44
                icon.click()
                expect(page.locator(panel_id)).to_be_visible()
                icon.click()
                expect(page.locator(panel_id)).to_be_hidden()
            expect(page.locator(".practice-intro")).to_be_hidden()
            expect(page.locator(".mobile-bank-context")).not_to_have_attribute("open","")
            assert page.locator(".mobile-bank-context + h3").bounding_box()["y"]<height
            page.locator("#reader-panel-toggle-2").click()
        else:
            for panel_id,inside in (("#reader-sections-panel","#sections"),("#reading-tools-panel","#reading-size")):
                panel=page.locator(panel_id)
                summary=panel.locator(":scope > summary")
                assert summary.bounding_box()["height"]>=44
                summary.click()
                expect(page.locator(inside)).to_be_hidden()
                summary.click()
                expect(page.locator(inside)).to_be_visible()
        page.locator("#reading-size").select_option("large")
        expect(page.locator("body")).to_have_attribute("data-reading-size","large")
        page.locator("#focus-study").click()
        expect(page.locator("#reader-aside")).not_to_be_visible()
        expect(page.locator("#focus-study")).to_have_attribute("aria-pressed","true")
        page.keyboard.press("Escape")
        expect(page.locator("#focus-study")).to_have_attribute("aria-pressed","false")
        if width>600:
            expect(page.locator("#reader-aside")).to_be_visible()
        else:
            expect(page.locator("#reader-panel-toggle-2")).to_be_visible()
        page.reload()
        ready()
        if width<=600:
            expect(page.locator("#reading-tools-panel")).to_be_hidden()
            page.locator("#reader-panel-toggle-2").click()
        expect(page.locator("#reading-size")).to_have_value("large")
        page.locator("#reading-size").select_option("normal")
        if width<=600:
            page.locator("#reader-panel-toggle-2").click()
            expect(page.locator(".study-mode-guide")).to_be_hidden()
        else:
            expect(page.locator(".study-mode-guide")).to_be_visible()
        fit()
        print(f"V11 home, library, chapter tabs, reader controls, practice, metrics and progress polish passed at {width}x{height}.",flush=True)
        # Cross-tab completion and saved question practice with real source.
        page.get_by_role("button",name="Quick 5-question practice").click()
        expect(page.locator(".question-meta h3")).to_have_text("Question 1 / 5")
        stem=page.locator(".question-stem").first.text_content()
        bookmark_stem=page.locator("button[data-bookmark-stem]").first.get_attribute("data-bookmark-stem")
        assert bookmark_stem
        page.locator("button[data-bookmark-stem]").first.click()
        expect(page.locator("button[data-bookmark-stem]").first).to_have_attribute("aria-pressed","true")
        other=ctx.new_page()
        other.goto(base+"?build="+commit+"#bookmarks")
        expect(other.locator("#marks .saved-practice-link").first).to_be_visible(timeout=30000)
        other.locator("#marks .saved-practice-link").first.click()
        expect(other.locator(".question-meta h3")).to_have_text("Question 1 / 1",timeout=30000)
        expect(other.locator(".question-stem").first).to_have_text(stem)
        assert other.locator(".question-stem").first.text_content()==stem
        assert other.locator(".question-stem").first.evaluate("""e=>!Array.from(e.textContent).some(c=>{const n=c.codePointAt(0);return n===0xfffd||(n>=0xd800&&n<=0xdfff)})""")
        expect(other.locator("button[data-bookmark-stem]").first).to_have_attribute("data-bookmark-stem",bookmark_stem)
        expect(other.get_by_role("button",name="Check answer")).to_be_disabled()
        other.locator("button[data-bookmark-stem]").first.click()
        expect(page.locator("button[data-bookmark-stem]").first).to_have_attribute("aria-pressed","false")
        other.close()
        go({"doc":sample})
        ready()
        second=ctx.new_page()
        second.goto(base+"?"+urlencode({"doc":sample,"build":commit}))
        expect(second.locator("#reader-completion input")).to_be_visible(timeout=30000)
        if second.locator("#reader-completion input").is_checked():
            second.locator("#reader-completion input").uncheck()
            expect(page.locator("#reader-completion input")).not_to_be_checked()
        second.locator("#reader-completion input").check()
        expect(page.locator("#reader-completion input")).to_be_checked()
        expect(page.locator(".quiz-bank-progress-line strong").last).to_have_text("100%")
        second.close()
        # Test genuine dark mode and reduced-motion CSS without changing study data.
        if page.locator("html").get_attribute("data-theme")!="dark":
            page.locator("#theme").click()
        expect(page.locator("html")).to_have_attribute("data-theme","dark")
        fit()
        assert page.locator(".reader-head").evaluate("e=>getComputedStyle(e).animationName")== "none"
        # Exercise named anchors with a real browser DOM; actual historical source aliases remain covered by PR8 tests.
        assert page.evaluate("""()=>{const root=document.createElement('div'),p=document.createElement('p'),a=document.createElement('a'),h=document.createElement('h2');a.name='old heading';p.append(a);root.append(p,h);return studyFragmentTarget(root,'#old%20heading')===h&&studyFragmentTarget(root,'#%zz')===null}""")
        print(f"V11.1 cross-tab completion, saved-question practice, fragment resolver and dark reduced-motion UI passed at {width}x{height}.",flush=True)




        print(f"Automatic bank completion, cumulative coverage, remaining questions, reload, chapter tracker and reset passed at {width}x{height}.",flush=True)
        print(f"Published V8 UI {width}x{height}: chapter metrics, compact index, original source links, PYQ answers, reduced motion and responsive layout passed.",flush=True)
        go({"doc":"Chapters/Respiratory-System/External-Practice-MCQs/"})
        ready()
        expect(page.locator("#reader-title")).to_have_text("External Practice Tests")
        expect(page.locator(".file-card")).to_have_count(3)
        fit()
        go({"doc":"Chapters/Respiratory-System/External-Practice-MCQs/Respiratory-High-Yield-External-Test-03-30.md"})
        ready()
        expect(page.locator("#practice[data-scoreable=true]")).to_be_visible()
        expect(page.locator("#practice")).to_contain_text("30 questions available for practice.")
        fit()
        go({"doc":"Chapters/Respiratory-System/External-Practice-MCQs/New-Heights-Academy-External-Test-02-50-Answer-Companion.md"})
        ready()
        expect(page.locator("#practice")).to_have_count(0)
        fit()
        print(f"Published external practice catalog and separate 30-question bank passed at {width}x{height}.",flush=True)
        # Published-only study insights check, using isolated synthetic learner data.
        go({"doc":sample})
        ready()
        insights_fixture=page.evaluate("""async p=>{
          const items=parseBank(await read(p)).items,d=emptyRoutine(),day=localDay();
          const answers=Object.fromEntries(items.slice(0,5).map(q=>[q.id,[...'ABCD'].find(a=>a!==q.key)]));
          updateRoutine(d,p,items,answers,day);
          localStorage.setItem(routineKey,JSON.stringify(d));
          const attempt={signature:bankSignature(items),selected:{[items[0].id]:items[0].key},at:0,deadline:Date.now()+600000,penalty:0,finished:true};
          localStorage.setItem('nursing-attempt-v1:'+p,JSON.stringify(attempt));
          return difficultyCounts(items);
        }""",sample)
        page.reload()
        ready()
        level=page.get_by_role("combobox",name="Learning difficulty")
        expect(level).to_be_visible()
        expect(level.locator("option[value=easy]")).to_have_text(f"Easy ({insights_fixture['easy']})")
        level.select_option("easy")
        page.get_by_role("button",name="Learn with instant feedback").click()
        expect(page.locator(".question-meta h3")).to_have_text(f"Question 1 / {insights_fixture['easy']}")
        expect(page.locator(".question-stem .difficulty-label[data-level=easy]")).to_be_visible()
        page.get_by_role("button",name="Exit learning").click()
        page.goto(base+"?build="+commit)
        for theme in ("light","dark"):
            page.evaluate("(t)=>localStorage.setItem('nursing-theme',t)",theme)
            page.reload(wait_until="domcontentloaded")
            expect(page.locator("html")).to_have_attribute("data-theme",theme)
            for panel in (page.locator("#weak-topics-panel"), page.locator("#test-history-panel")):
                expect(panel).not_to_have_attribute("open","")
                expect(panel.locator(":scope > .study-panel-body")).to_be_hidden()
                expect(panel.locator(":scope > summary .insight-count")).to_be_visible()
                panel.locator(":scope > summary").click()
                expect(panel).to_have_attribute("open","")
                expect(panel.locator(".insight-card").first).to_be_visible()
                assert panel.locator(".insight-card").first.bounding_box()["height"] <= 240
                assert panel.locator(".insight-metric").evaluate_all("els=>new Set(els.map(e=>getComputedStyle(e).backgroundColor)).size >= 2")
                assert panel.locator(":scope > summary").bounding_box()["height"]>=44
                panel.locator(":scope > summary").click()
                expect(panel.locator(":scope > .study-panel-body")).to_be_hidden()
                panel.locator(":scope > summary").click()
                expect(panel.locator(".insight-card").first).to_be_visible()
            fit()
            print(f"Compact study insights {theme} {width}x{height}: collapsed defaults, count, color, size and reversible disclosure passed.",flush=True)
        expect(page.locator("#weak-topics-panel")).to_contain_text("0 / 5 correct",timeout=30000)
        expect(page.locator("#test-history-panel")).to_contain_text("Date not recorded")
        expect(page.locator("#test-history-panel")).to_contain_text("Duration unavailable")
        expect(page.locator("#test-history-panel")).to_contain_text("Score 1.00 / 44")
        fit()
        page.locator("#weak-topics-panel").get_by_role("link",name="Practise this topic").click()
        expect(page.locator(".question-meta h3")).to_have_text("Question 1 / 5",timeout=30000)
        fit()
        print(f"Published weak-topic practice, difficulty filter and recovered score history passed at {width}x{height}.",flush=True)
        ctx.close()
    browser.close()
