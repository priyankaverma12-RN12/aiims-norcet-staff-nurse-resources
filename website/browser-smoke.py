"""Run browser integration checks against the actual built chapter snapshot."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
import json, tempfile
from threading import Thread
from urllib.parse import urljoin, urlencode, unquote, urlsplit
from playwright.sync_api import sync_playwright, expect

site = Path(__file__).resolve().parent
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(site)))
Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/"
sample = "Chapters/Respiratory-System/MCQs/Day-01-Complete-Respiratory-Anatomy-Physiology.md"

def ready(page):
    expect(page.locator("#status")).to_have_text(__import__("re").compile(r"^Live source"), timeout=30000)
    expect(page.locator("#reader-title")).to_be_visible(timeout=10000)
    context=page.locator(".mobile-bank-context")
    if context.count():
        expect(context.locator(":scope > summary")).to_be_visible()
        if context.get_attribute("open") is None:
            expect(context.locator(".bank-practice-table")).to_be_hidden()
        expect(page.locator(".bank-supporting-references")).not_to_have_attribute("open","")
        expect(page.locator(".bank-support-table a").first).to_be_attached()
    elif page.locator("#unified-pyq").count():
        expect(page.locator("#unified-pyq")).to_be_visible(timeout=10000)
    elif page.locator(".chapter-destination-list").count():
        expect(page.locator(".chapter-destination-list")).to_be_visible(timeout=10000)
        expect(page.locator("#reader-sections-panel")).to_be_hidden()
        expect(page.locator("#content h1:visible")).to_have_count(0)
    elif page.viewport_size["width"]>600:
        expect(page.locator("#content h1").first).to_be_visible(timeout=10000)

def no_overflow(page):
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2"), "Horizontal overflow"


def verify_chapter_folders(page):
    destinations=page.locator(".chapter-destination-list")
    expect(destinations).to_be_visible()
    assert destinations.evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length>=2 && e.scrollWidth<=e.clientWidth+2")
    for folder in ("MCQs","Concepts","Mock-Tests","Previous-Year-Questions"):
        link=destinations.locator(f"[data-study-section='{folder}']")
        expect(link).to_be_visible()
        assert link.evaluate("(a,f)=>new URL(a.href).searchParams.get('doc').endsWith('/'+f+'/')",folder)
    topics=page.locator(".chapter-topic-disclosure")
    expect(topics).not_to_have_attribute("open","")
    topics.locator(":scope > summary").click()
    for folder in ("External-Practice-MCQs","Revision"):
        extra=topics.locator(f".chapter-topic-shortcuts [data-study-section='{folder}']")
        if extra.count():
            expect(extra).to_be_visible()
            assert extra.evaluate("(a,f)=>new URL(a.href).searchParams.get('doc').endsWith('/'+f+'/')",folder)
    expect(page.locator(".index-resource-group").first).to_be_visible()
    expect(page.locator(".index-resource-group[open]")).to_have_count(0)
    expect(page.locator("#original-index")).not_to_have_attribute("open","")
    expect(page.locator(".outline-card")).not_to_have_attribute("open","")
    for kind in ("theory","mcq","mock","pyq"):
        group=page.locator(f".index-resource-group[data-kind={kind}]")
        expect(group).to_have_count(1)
        summary=group.locator(":scope > summary")
        assert summary.bounding_box()["height"]>=44, f"Chapter folder {kind} below 44px"
        summary.click()
        expect(group).to_have_attribute("open","")
        expect(page.locator(".index-resource-group[open]")).to_have_count(1)
        expect(group.locator(".index-link-list")).to_be_visible()
        assert group.locator(".index-link-list a[href]").evaluate_all("""(els,k)=>els.every(a=>{
            const path=new URL(a.href).searchParams.get('doc');
            if(!path)return true;
            const type=getResourceMeta(path).type;
            const folder=path.split('/')[2];
            return (type==='Mock test'||type==='Draft question set'?'mock':({Concepts:'theory',MCQs:'mcq','Mock-Tests':'mock','Previous-Year-Questions':'pyq'}[folder]||'other'))===k;
        })""",kind)
        summary.click()
        expect(group).not_to_have_attribute("open","")
        no_overflow(page)
    outline_control="#reader-panel-toggle-1" if page.viewport_size["width"]<=600 else ".outline-card > summary"
    for selector in ("#original-index > summary",outline_control):
        assert page.locator(selector).bounding_box()["height"]>=44, f"{selector} below 44px"
    expect(page.locator(".index-resource-group[open]")).to_have_count(0)
    topics.locator(":scope > summary").click()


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
            # Pending shortcut disappears only when all exact linked IDs are done,
            # and returns after the original saved state is restored.
            pending_fixture=metrics_page.evaluate("""()=>{const old=localStorage.getItem(videoDoneKey),done=loadVideoDone();for(const v of studyInventory.videoCatalog['Nursing-Foundations'])if(validVideoId(v.id))done.add(v.id);storage(videoDoneKey,JSON.stringify([...done]));refreshVideoDone();return old}""")
            try:
                expect(tile.locator("[data-pending-videos]")).to_be_hidden()
                expect(chapter_row.locator("[data-pending-videos]")).to_be_hidden()
            finally:
                metrics_page.evaluate("""old=>{if(old===null)localStorage.removeItem(videoDoneKey);else localStorage.setItem(videoDoneKey,old);refreshVideoDone()}""",pending_fixture)
            expect(tile.locator("[data-pending-videos]")).to_be_visible()
            expect(chapter_row.locator("[data-pending-videos]")).to_be_visible()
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

try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        desktop = browser.new_context(viewport={"width": 1440, "height": 900})
        page = desktop.new_page()
        page.on("console", lambda message: print("BROWSER ERROR:",message.text,flush=True) if message.type=="error" else None)
        page.on("pageerror",lambda error: print("PAGE ERROR:",error,flush=True))
        # Dedicated personal routes; existing storage and Home panels remain intact.
        personal = desktop.new_page()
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
        expect(personal.locator("#recent-panel .personal-preview-link")).to_have_count(0)
        expect(personal.locator("#resume-page [data-pending-videos]")).to_have_count(0)
        expect(personal.locator("#recent .resource-question-count")).to_have_count(0)
        assert personal.evaluate("document.documentElement.scrollWidth <= window.innerWidth+2")
        expect(personal.locator("#recent .recent-card").first).to_be_visible(timeout=30000)
        assert "Respiratory-System" in personal.locator("#recent .recent-card").first.get_attribute("href")
        assert personal.locator("#recent").evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(\' \').length===1"), "Resume should keep a compact reading list"
        assert personal.locator("#recent .recent-card").first.evaluate("e=>e.getBoundingClientRect().height<=170 && e.scrollWidth<=e.clientWidth+2"), "Resume card should fit its compact row"
        personal.evaluate("localStorage.removeItem('nursing-last')")
        personal.close()
        # The source must be the exact checkout; raw-main outages cannot affect Markdown reading.
        for source in ("Chapters/NORCET-Full-Chapter-Index.md", sample):
            response=page.request.get(base+"source-cache/"+source)
            assert response.ok and response.body()==(site.parent/source).read_bytes(), source
        page.route("https://raw.githubusercontent.com/**/*.md", lambda route: route.abort())
        page.goto(base)
        cards = page.locator("#chapters .chapter")
        expect(page.locator("#daily-study .daily-action").first).to_be_visible(timeout=30000)
        verify_daily_palette(page)
        expect(page.locator(".hero-library")).to_be_visible()
        expect(page.locator(".hero-library")).to_have_attribute("href","./?library=1")
        assert page.locator(".hero").evaluate("e=>getComputedStyle(e).animationName==='none'")
        assert page.locator("#theme").evaluate("e=>getComputedStyle(e).webkitTapHighlightColor==='rgba(0, 0, 0, 0)'")
        assert page.locator(".topbar nav > a, .topbar nav > details > summary").all_text_contents() == ["Home", "Library", "My Progress", "Metrics", "More"]
        expect(page.locator("#library")).to_be_hidden()
        expect(page.locator("#home #library")).to_have_count(0)
        expect(cards).to_have_count(0)
        for panel_id in ("#performance-panel","#daily-panel"):
            expect(page.locator(panel_id)).to_have_attribute("open","")
        for panel_id in ("#recent-panel","#saved-panel"):
            expect(page.locator(panel_id)).not_to_have_attribute("open","")
            expect(page.locator(panel_id+" > .study-panel-body")).to_be_hidden()
        count = int(page.locator("#chapter-total").text_content())
        assert count >= 35, f"Expected at least 35 chapters, found {count}"
        expect(page.locator("#daily-study")).to_be_visible()
        expect(page.locator(".daily-progress-label strong")).to_have_text("0 / 50 MCQs")
        expect(page.locator(".study-day")).to_have_count(7)
        expect(page.locator(".study-day-date")).to_have_count(7)
        assert page.locator(".study-day").evaluate_all("els=>els.map(e=>e.dataset.day).join()===Array.from({length:7},(_,i)=>offsetDay(localDay(),-i)).join()")
        expect(page.locator("#welcome-date")).to_have_text(__import__("re").compile(r"\d{4}"))
        expect(page.locator("#welcome-greeting")).to_contain_text("Ready to learn?")
        assert page.locator("#welcome-date").evaluate("e=>e.dateTime===localDay()")
        assert page.locator(".study-day-date").first.evaluate("e=>e.textContent===new Date(localDay()+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'})")
        expect(page.locator(".topbar .github-link")).to_have_count(0)
        assert page.evaluate("()=>DOMPurify.version==='3.4.17'")
        assert page.evaluate("""()=>{const holder=document.createElement('div');holder.innerHTML=DOMPurify.sanitize('<details><summary>Answer</summary><p>Safe text</p></details><script>unsafe</script><img src=x onerror=unsafe>',{ADD_TAGS:['details','summary'],FORBID_TAGS:['style','iframe','form'],FORBID_ATTR:['style','srcset']});return !!holder.querySelector('details summary')&&!holder.querySelector('script,[onerror]')}""")
        assert page.locator(".topbar").evaluate("e=>getComputedStyle(e).position")== "sticky"
        # React shell deliberately changes desktop navigation to a collapsible rail.
        expect(page.locator("html")).to_have_class(__import__("re").compile(r"studio-react"))
        assert page.locator(".studio-nav").bounding_box()["width"] >= 200
        page.locator(".studio-rail-toggle").click()
        expect(page.locator("body")).to_have_class(__import__("re").compile(r"studio-rail-collapsed"))
        assert page.locator(".studio-nav").bounding_box()["width"] <= 80
        page.reload()
        expect(page.locator("body")).to_have_class(__import__("re").compile(r"studio-rail-collapsed"))
        assert page.locator(".studio-nav").bounding_box()["width"] <= 80
        page.locator(".studio-rail-toggle").click()
        expect(page.locator("body")).not_to_have_class(__import__("re").compile(r"studio-rail-collapsed"))
        page.locator(".studio-find").click()
        expect(page.locator(".studio-search-dialog")).to_be_visible()
        page.locator(".studio-search-box input").fill("respiratory")
        expect(page.locator(".studio-search-results a[href='./?doc=Chapters%2FRespiratory-System%2FREADME.md']")).to_be_visible()
        expect(page.locator(".studio-search-results a[href='./?doc=Chapters%2FRespiratory-System%2FMCQs%2F']")).to_be_visible()
        expect(page.locator(".studio-search-results a").last).to_have_attribute("href","./?library=1&q=respiratory")
        page.keyboard.press("Escape")
        expect(page.locator(".studio-search-dialog")).to_be_hidden()
        expect(page.locator(".studio-find")).to_be_focused()
        page.locator(".hero-library").focus()
        page.keyboard.press("Control+k")
        expect(page.locator(".studio-search-dialog")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.locator(".hero-library")).to_be_focused()

        # V11.2: actual computed layout, keyboard focus and daily milestone grid.
        expect(page.locator("#home #library-overview")).to_have_count(0)
        totals=json.loads((site/"study-metrics.json").read_text(encoding="utf-8"))["totals"]
        kinds=("mcq","mock","pyq","imported","embedded")
        total_label=page.evaluate("(n)=>n.toLocaleString('en-IN')",sum(totals[k] for k in kinds))
        expect(page.locator("#home-question-inventory")).to_have_count(0)
        expect(page.locator("#library-overview")).to_be_hidden()
        expect(page.locator("#performance-panel")).to_have_attribute("open","")
        expect(page.locator(".performance-period")).to_have_count(3)
        verify_ambient_cards(page,".performance-period",3)
        expect(page.locator(".performance-detail")).to_have_count(0)
        expect(page.locator(".performance-period[data-period=daily] .period-accuracy .period-badge-value")).to_have_text("—")
        assert page.locator(".performance-period").evaluate_all("""cards=>{const labels=['Accuracy','Correct','Incorrect','Unanswered'];const rows=cards.map(c=>[...c.querySelectorAll('.period-badge')]);return cards.length===3&&rows.every(r=>r.map(x=>x.querySelector('.period-badge-label').textContent).join('|')===labels.join('|'))&&rows[0].every((x,i)=>rows.every(r=>Math.abs(r[i].getBoundingClientRect().top-x.getBoundingClientRect().top)<2&&Math.abs(r[i].getBoundingClientRect().height-x.getBoundingClientRect().height)<2&&getComputedStyle(r[i]).backgroundColor===getComputedStyle(x).backgroundColor))}""")
        page.evaluate("""()=>{const d=emptyRoutine(),q=[{id:'1',stem:'Fixture A',options:['A','B','C','D'],key:'A'},{id:'2',stem:'Fixture B',options:['A','B','C','D'],key:'B'},{id:'3',stem:'Fixture C',options:['A','B','C','D'],key:'C'}];updateRoutine(d,'fixture',q,{1:'A',2:'A'},localDay(),true);saveRoutine(d);document.dispatchEvent(new CustomEvent('study-progress-change'))}""")
        expect(page.locator(".performance-period[data-period=daily] strong")).to_have_text("2")
        expect(page.locator(".performance-period[data-period=daily] .period-wrong .period-badge-value")).to_have_text("1")
        expect(page.locator(".performance-period[data-period=daily] .period-skips .period-badge-value")).to_have_text("1")
        expect(page.locator(".performance-period[data-period=daily] .period-accuracy .period-badge-value")).to_have_text("50.0%")
        expect(page.locator(".performance-period[data-period=daily] .period-correct .period-badge-value")).to_have_text("1 / 2")
        expect(page.locator(".performance-period[data-period=daily] .period-wrong .period-badge-sub")).to_have_text("50.0%")
        expect(page.locator(".performance-period[data-period=daily] .period-skips .period-badge-sub")).to_have_text("33.3% skipped")
        assert page.locator(".performance-period").evaluate_all("""cards=>{const labels=['Accuracy','Correct','Incorrect','Unanswered'];const rows=cards.map(c=>[...c.querySelectorAll('.period-badge')]);return cards.length===3&&rows.every(r=>r.map(x=>x.querySelector('.period-badge-label').textContent).join('|')===labels.join('|'))&&rows[0].every((x,i)=>rows.every(r=>Math.abs(r[i].getBoundingClientRect().top-x.getBoundingClientRect().top)<2&&Math.abs(r[i].getBoundingClientRect().height-x.getBoundingClientRect().height)<2&&getComputedStyle(r[i]).backgroundColor===getComputedStyle(x).backgroundColor))}""")
        expect(page.locator(".performance-detail")).to_have_count(0)
        page.evaluate("()=>{const d=loadRoutine();delete d.outcomes;saveRoutine(d);document.dispatchEvent(new CustomEvent('study-progress-change'))}")
        expect(page.locator(".performance-period[data-period=daily] .period-accuracy .period-badge-value")).to_have_text("50.0%")
        expect(page.locator(".performance-period[data-period=weekly] strong")).to_have_text("2")
        expect(page.locator(".performance-period[data-period=monthly] strong")).to_have_text("2")
        page.evaluate("()=>{localStorage.removeItem(routineKey);document.dispatchEvent(new CustomEvent('study-progress-change'))}")
        expect(page.locator(".performance-period[data-period=daily] strong")).to_have_text("0")
        assert page.locator(".hero").bounding_box()["height"]<=240
        assert page.locator("#performance-panel").bounding_box()["y"]>page.locator("#daily-study").bounding_box()["y"]
        assert page.evaluate("()=>{const a=document.querySelector('#performance-panel'),b=document.querySelector('#daily-panel'),w=document.querySelector('#weak-topics-panel'),h=document.querySelector('#test-history-panel');return b.nextElementSibling===a&&!!(a.compareDocumentPosition(w)&Node.DOCUMENT_POSITION_FOLLOWING)&&!!(w.compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING)}")
        expect(page.locator(".daily-week-details")).to_have_attribute("open","")
        expect(page.locator(".study-day.today")).to_be_visible()
        expect(page.locator(".week-highlights .week-highlight")).to_have_count(3)
        verify_ambient_cards(page,".week-highlights .week-highlight",3)
        expect(page.locator(".week-summary-title")).to_have_text("Last 7 days")
        expect(page.locator(".week-breakdown-title")).to_have_text("Day-by-day activity")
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
        print("V11.7 compact desktop overview dimensions:",page.locator(".hero").bounding_box()["height"],page.locator("#performance-panel").bounding_box()["height"],flush=True)
        assert page.locator(".daily-milestones").evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length")==4
        page.keyboard.press("Tab")
        page.locator("#library-link").focus()
        assert page.locator("#library-link").evaluate("e=>getComputedStyle(e).outlineStyle==='solid' && parseFloat(getComputedStyle(e).outlineWidth)>=2")
        assert page.locator("#library-link").bounding_box()["height"]>=43
        print("V11.2 desktop homepage, daily milestones and keyboard focus passed.",flush=True)
        page.locator("#library-link").click()
        expect(page.locator("#library")).to_be_visible()
        expect(page.locator("#home")).to_be_hidden()
        expect(page.locator("#library-link")).to_have_attribute("aria-current","page")
        assert __import__("urllib.parse",fromlist=["parse_qs"]).parse_qs(__import__("urllib.parse",fromlist=["urlsplit"]).urlsplit(page.url).query)["library"]==["1"]
        expect(cards).to_have_count(count,timeout=30000)
        expect(page.locator("#library #library-overview")).to_be_visible()
        totals=json.loads((site/"study-metrics.json").read_text(encoding="utf-8"))["totals"]
        kinds=("mcq","mock","pyq","imported","embedded")
        expect(page.locator("#mcq-total")).to_have_text(page.evaluate("(n)=>n.toLocaleString('en-IN')",sum(totals[k] for k in kinds)))
        for kind in kinds:
            expect(page.locator("#question-count-"+kind)).to_have_text(page.evaluate("(n)=>n.toLocaleString('en-IN')",totals[kind]))
        expect(page.locator("#question-breakdown")).to_be_visible()
        expect(page.locator("#question-breakdown")).not_to_contain_text("practice slots")
        assert page.locator(".stats>.stat").count()==7
        assert page.locator(".stats").evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length")==7
        assert page.locator(".stats").bounding_box()["height"]<=110
        assert page.locator(".chapter-group").count() >= 8
        page.goto(base+"#library")
        expect(cards).to_have_count(count,timeout=30000)
        expect(page.locator("#home")).to_be_hidden()
        assert "?library=1" in page.url and not page.url.endswith("#library")
        page.locator("#home-link").click()
        expect(page.locator("#home")).to_be_visible()
        expect(page.locator("#library")).to_be_hidden()
        for panel_id in ("#performance-panel","#daily-panel"):
            expect(page.locator(panel_id)).to_have_attribute("open","")
        for panel_id in ("#recent-panel","#saved-panel"):
            expect(page.locator(panel_id)).not_to_have_attribute("open","")
            expect(page.locator(panel_id+" > .study-panel-body")).to_be_hidden()
        page.locator("#library-link").click()
        expect(cards).to_have_count(count,timeout=30000)
        assert page.locator("#library .library-toolbar").evaluate("e=>Math.abs(e.querySelector('h1').getBoundingClientRect().left-e.getBoundingClientRect().left)<2")
        print("V12.5 desktop dedicated Library, legacy route and expanded Home passed.",flush=True)
        assert page.locator('.chapter-card').filter(has_text='Nursing Foundations').get_by_text('Revision',exact=True).count()==0
        expect(page.locator("#library-filters")).to_be_hidden()
        expect(page.locator(".chapter-card-details[open]")).to_have_count(0)
        page.locator("#library-search-toggle").click()
        page.locator("#search").fill("Respiratory")
        expect(cards).to_have_count(1)
        primary=page.locator(".primary-chapter-links")
        for section in ("MCQs","Concepts","Mock-Tests","Previous-Year-Questions"):
            expect(primary.locator(f"a[data-study-section='{section}']")).to_be_visible()
        page.locator("#clear-library").click()
        expect(cards).to_have_count(count)
        expect(page.locator("#clear-library")).not_to_be_visible()
        page.locator("#group-filter").select_option(index=1)
        assert 0 < cards.count() < count
        page.locator("#group-filter").select_option("")
        expect(cards).to_have_count(count)
        page.locator("#theme").click()
        assert page.locator("html").get_attribute("data-theme") in ("dark", "light")
        hrefs = cards.evaluate_all("(items) => items.map(a => a.href)")
        assert len(set(hrefs)) == count
        inventory_at_start=json.loads((site/"study-metrics.json").read_text(encoding="utf-8"))
        chapter_ids=cards.evaluate_all("els=>els.map(e=>new URL(e.href).searchParams.get('doc').split('/')[1])")
        assert set(chapter_ids)=={c["id"] for c in inventory_at_start["chapters"]}
        assert len(chapter_ids)==len(set(chapter_ids))
        if "Nervous-System" in chapter_ids and "Neurological-System" in chapter_ids:
            expect(page.locator('.chapter[href*="Nervous-System%2FREADME.md"]')).to_contain_text("legacy")
            expect(page.locator('.chapter[href*="Neurological-System%2FREADME.md"]')).to_have_count(1)
        assert page.evaluate("()=>completeLibrary('',{chapters:[{id:'Future-Chapter',name:'Future Chapter'}]}).map(c=>c.id).join(',')")=="Future-Chapter"
        print(f"V11.5 all {count} inventory chapters reachable with original identities.",flush=True)
        catalog_at_start=json.loads((site/"site-catalog.json").read_text(encoding="utf-8"))
        from urllib.parse import parse_qs, urlsplit
        shortcuts=page.locator(".chapter-links a").evaluate_all("(links) => links.map(a => a.href)")
        for href in shortcuts:
            target=parse_qs(urlsplit(href).query)["doc"][0].rstrip("/")
            assert target in catalog_at_start["directories"], f"Missing navigation target: {target}"
        print(f"All {len(shortcuts)} chapter resource shortcuts match real repository folders.",flush=True)
        no_overflow(page)
        for href in hrefs:
            page.goto(href)
            ready(page)
        print(f"All {count} chapter pages loaded in Chromium", flush=True)
        page.goto(base+"?metrics=1&chapter=Nursing-Foundations")
        expect(page.locator("#metrics-totals .metric-tile")).to_have_count(7,timeout=30000)
        verify_ambient_cards(page,"#metrics-totals .metric-tile",7)
        verify_mission_goal(page,inventory_at_start)
        expect(page.locator(".mock-draft-total")).to_have_count(0)
        expect(page.locator("#metrics-method")).to_have_count(0)
        expect(page.locator("#metrics-chapter")).to_have_value("Nursing-Foundations")
        expect(page.locator("#metrics-personal .history-month")).to_have_count(12)
        expect(page.locator("#metrics-personal .history-period")).to_have_count(3)
        for target in ("#history-panel-toggle","#metrics-summary-panel"):
            panel=page.locator(target)
            panel.locator(":scope > summary").click()
            expect(panel.locator(":scope > .study-panel-body")).to_be_hidden()
            panel.locator(":scope > summary").click()
            expect(panel.locator(":scope > .study-panel-body")).to_be_visible()
        expect(page.locator("#metrics-filter-panel")).to_be_hidden()
        expect(page.locator("#metrics-filter-toggle")).to_have_attribute("aria-expanded","false")
        page.locator("#metrics-filter-toggle").click()
        expect(page.locator("#metrics-filter-panel")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.locator("#metrics-filter-panel")).to_be_hidden()
        page.locator("#metrics-filter-toggle").click()
        # Temporary isolated fixture, restore exactly before the existing integration suite.
        page.evaluate("""()=>{window.historyFixtureBackup=localStorage.getItem(routineKey);const d=emptyRoutine();const t=localDay();d.days[t]={'fixture':['one','one','two']};d.days['2020-12-15']={'fixture':['old']};localStorage.setItem(routineKey,JSON.stringify(d));document.dispatchEvent(new CustomEvent('study-progress-change'))}""")
        expect(page.locator('[data-period=today] .history-solved')).to_have_text("2")
        expect(page.locator('[data-period=week] .history-solved')).to_have_text("2")
        expect(page.locator('[data-period=month] .history-solved')).to_have_text("2")
        assert page.locator("#study-history-year option").count()>=5
        page.locator("#metrics-personal .history-disclosure > summary").first.click()
        page.locator("#study-history-year").select_option("2020")
        expect(page.locator('[data-month="2020-12"] .history-month-solved')).to_have_text("1")
        page.evaluate("""()=>{if(window.historyFixtureBackup===null)localStorage.removeItem(routineKey);else localStorage.setItem(routineKey,window.historyFixtureBackup);document.dispatchEvent(new CustomEvent('study-progress-change'))}""")
        no_overflow(page)
        verify_month_outcomes(page)
        print("V11.3 calendar totals, year navigation and historical activity passed.",flush=True)
        assert page.locator("#metrics-chapter").bounding_box()["height"]>=43
        expect(page.locator("#metrics-list")).to_have_count(0)
        expect(page.locator(".metric-chapter")).to_have_count(0)
        metrics=json.loads((site/"study-metrics.json").read_text(encoding="utf-8"))
        chapter=next(c for c in metrics["chapters"] if c["id"]=="Nursing-Foundations")
        expect(page.locator('#metrics-totals [data-category=mcq] strong')).to_have_text(page.evaluate("(n)=>n.toLocaleString('en-IN')",chapter["totals"]["mcq"]))
        page.goto(base+"?progress=1&chapter=Nursing-Foundations")
        expect(page.locator(".progress-inventory .inventory-heading strong")).to_have_text(page.evaluate("(n)=>n.toLocaleString('en-IN')",sum(chapter["totals"][k] for k in kinds)))
        expect(page.locator(".inventory-note, .video-library-note")).to_have_count(0)
        expect(page.locator("#progress-summary")).not_to_contain_text("completion excludes drafts")
        expect(page.locator(".completion-chapter > summary .progress-inventory-label")).to_contain_text("available question")
        expand_folders(page,"progress","mcq")
        expect(page.locator(".progress-chapter-shortcuts a")).to_have_count(4)
        assert page.locator(".completion-resource").first.evaluate("e=>{const a=e.querySelector('.completion-resource-link').getBoundingClientRect(),c=e.querySelector('.completion-control').getBoundingClientRect();return c.left>=a.right-1&&Math.abs(c.top-a.top)<=1}")
        expect(page.locator(".completion-category[data-kind=mcq] > summary .progress-inventory-label")).to_contain_text("available question")
        expect(page.locator(".completion-resource-link .progress-inventory-label").first).to_be_visible()
        no_overflow(page)
        page.goto(base+"?"+urlencode({"doc":"Chapters/Nursing-Foundations/Previous-Year-Questions/01-Nursing-Process-Reported-Evidence.md"}))
        ready(page)
        expect(page.locator(".pyq-card").first).to_be_visible()
        expect(page.locator(".pyq-card").first.locator(".pyq-options li")).to_have_count(4)
        expect(page.locator(".pyq-card").first.locator(".pyq-exam-source a")).to_be_visible()
        expect(page.locator(".pyq-card").first.locator(".pyq-explanation")).not_to_have_attribute("open","")
        page.locator(".pyq-card").first.locator(".pyq-explanation summary").click()
        expect(page.locator(".pyq-card").first.locator(".pyq-source-links a.video-link").first).to_be_visible()
        no_overflow(page)
        print("Metrics totals, topic filter, PYQ cards, original explanation and source video links passed.",flush=True)
        # Unified previous-year practice uses the actual published source identities.
        pyq_folder="Chapters/Nursing-Foundations/Previous-Year-Questions/"
        pyq_records=[r for r in chapter["records"] if r["category"]=="pyq"]
        page.goto(base+"?"+urlencode({"doc":pyq_folder}))
        ready(page)
        unified=page.locator("#unified-pyq")
        expect(unified).to_have_attribute("data-source-slots",str(sum(r["slots"] for r in pyq_records)))
        expect(unified).to_have_attribute("data-scoreable",str(sum(r["scoreable"] for r in pyq_records)))
        expect(unified).to_have_attribute("data-interactive",str(sum(r["scoreable"] for r in pyq_records)))
        assert int(unified.get_attribute("data-source-cards"))>0
        expect(page.locator("#content h1:visible")).to_have_count(0)
        expect(unified.locator(".unified-pyq-resources")).not_to_have_attribute("open","")
        expect(page.locator(".tracked-resource-card")).to_have_count(0)
        # The user's exact respiration source remains readable here, not a fake scoreable bank.
        search=unified.get_by_role("searchbox",name="Search previous year questions")
        search.fill("Cheyne")
        legacy=unified.locator('.unified-pyq-card[data-source-path$="03C-Respiration-Reported-Evidence.md"]').first
        expect(legacy).to_have_attribute("data-mode","source")
        expect(legacy.locator(".pyq-explanation")).not_to_have_attribute("open","")
        legacy.locator(".pyq-explanation summary").click()
        expect(legacy.locator(".pyq-source-links a").first).to_be_visible()
        search.fill("")
        exams=unified.get_by_role("combobox",name="Exam")
        exams.select_option("NORCET")
        assert unified.locator(".unified-pyq-card").count()>0
        assert unified.locator(".unified-pyq-card .unified-pyq-meta").evaluate_all("els=>els.every(e=>[...e.children].some(c=>c.textContent==='NORCET'))")
        exams.select_option("all")
        # Check a single item from a multi-item source while keeping its other existing
        # fingerprints. The unified chapter page must never create a synthetic progress bank.
        multi=next(r for r in pyq_records if r["scoreable"]>=2)
        search.fill(multi["title"])
        interactive=unified.locator('.unified-pyq-card[data-mode=interactive][data-source-path="'+multi["path"]+'"]').first
        expect(interactive).to_be_visible()
        path=interactive.get_attribute("data-source-path")
        key=interactive.get_attribute("data-question-key")
        backup=page.evaluate("()=>localStorage.getItem(routineKey)")
        timing_before=page.evaluate('([p,k])=>readQuestionTimings(p,k).map(r=>questionTimingKey(r))',[path,key])
        try:
            info=page.evaluate("""async([p,k])=>{const items=parseBank(await read(p)).items,q=items.find(x=>practiceKey(x)===k),other=items.find(x=>practiceKey(x)!==k);const d=emptyRoutine();if(other)updateRoutine(d,p,items,{[other.id]:other.key});localStorage.setItem(routineKey,JSON.stringify(d));return {key:q.key,other:other?practiceKey(other):null,total:items.length}}""",[path,key])
            assert info["total"]>=2, "Expected a real multi-question source"
            previous=interactive.locator("input[type=radio][value='"+info["key"]+"']")
            previous.check()
            interactive.get_by_role("button",name="Check answer").click()
            expect(interactive).to_have_attribute("data-outcome","correct")
            expect(interactive.locator(".unified-pyq-explanation")).to_be_visible()
            timing_new=page.evaluate("""([p,k,before])=>readQuestionTimings(p,k).filter(r=>!before.includes(questionTimingKey(r)))""",[path,key,timing_before])
            assert len(timing_new)==1 and timing_new[0]["mode"]=="pyq" and timing_new[0]["outcome"]=="correct" and timing_new[0]["durationMs"] is not None, timing_new
            assert page.evaluate("""([p,k,other,total,folder])=>{const d=loadRoutine(),b=d.banks[p];return b.total===total&&b.questions[k].right&&(!other||b.questions[other].right)&&!d.banks[folder]}""",[path,key,info["other"],info["total"],pyq_folder])
        finally:
            page.evaluate('([p,k,before])=>{for(const r of readQuestionTimings(p,k))if(!before.includes(questionTimingKey(r)))localStorage.removeItem(questionTimingKey(r))}',[path,key,timing_before])
            page.evaluate("""v=>{if(v===null)localStorage.removeItem(routineKey);else localStorage.setItem(routineKey,v);document.dispatchEvent(new CustomEvent('study-progress-change'))}""",backup)
        no_overflow(page)
        # Exact direct source URLs remain functional and provide a single-route return.
        page.goto(base+"?"+urlencode({"doc":pyq_folder+"03C-Respiration-Reported-Evidence.md"}))
        ready(page)
        expect(page.locator(".pyq-card").first).to_be_visible()
        expect(page.locator(".unified-pyq-document-link")).to_be_visible()
        assert page.locator(".unified-pyq-document-link").evaluate("(a,p)=>new URL(a.href).searchParams.get('doc')===p",pyq_folder)
        print("Unified chapter PYQ study, national filter, legacy source cards and original-path progress passed.",flush=True)
        # A chapter overview uses Assets/... relative to its own directory.
        page.goto(base + "?" + urlencode({"doc":"Chapters/Respiratory-System/README.md"}))
        ready(page)
        # Mixed source documents must appear in MCQ practice, not the Theory folder.
        mixed_prefix="Chapters/Cardiovascular-System/Concepts/"
        mixed_names=("Cardiovascular-System-Master-Guide.md","Extra-High-Yield-Concepts-and-MCQs.md")
        page.goto(base+"?"+urlencode({"doc":mixed_prefix}))
        ready(page)
        for name in mixed_names:
            expect(page.locator(".file-card[href*='"+name+"']")).to_have_count(0)
        expect(page.locator(".file-card").first).to_be_visible()
        page.goto(base+"?"+urlencode({"doc":"Chapters/Cardiovascular-System/MCQs/"}))
        ready(page)
        mcq=page.locator("#unified-mcq")
        expect(mcq).to_be_visible()
        expect(mcq.locator(".unified-pyq-card[data-mode=interactive]").first).to_be_visible()
        assert mcq.locator(".unified-pyq-card").count()<=12
        expect(mcq.locator(".unified-mcq-resources")).not_to_have_attribute("open","")
        mcq.locator(".unified-mcq-resources > summary").click()
        for name in mixed_names:
            expect(page.locator(".file-card[href*='"+name+"']")).to_be_visible()
        page.goto(base+"?"+urlencode({"doc":mixed_prefix+mixed_names[0]}))
        ready(page)
        expect(page.locator("#reader-kind")).to_have_text("MCQ practice · includes theory notes")
        expect(page.locator("#reader-kind")).to_have_attribute("data-kind","mcq")
        expect(page.locator("#sections [aria-current=page]")).to_have_attribute("data-study-section","MCQs")
        expect(page.locator("#practice")).to_be_attached()
        expect(page.locator("#content h1")).to_contain_text("Cardiovascular System")
        assert page.evaluate("""async()=>{const d=await getMetrics();return Object.values(d.resources).every(m=>m.type!=='Theory'||!m.slots)}""")
        no_overflow(page)
        page.goto(base+"?"+urlencode({"doc":"Chapters/Renal-and-Urinary-System/Concepts/Acute-Kidney-Injury.md"}))
        ready(page)
        expect(page.locator("#practice")).to_have_count(0)
        expect(page.locator("#content h1")).to_be_visible()
        print("Mixed guides isolated from Theory; original reader path and interactive practice retained.",flush=True)
        # A section-specific index only presents its own resource category.
        for scoped_path,kind in [
            ("Chapters/Nursing-Foundations/Concepts/Nursing-Foundations-Topic-Coverage-Map.md","theory"),
            ("Chapters/Nursing-Foundations/MCQs/Nursing-Foundations-Topic-Wise-MCQ-Index.md","mcq"),
            ("Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-Test-Plan.md","mock"),
            ("Chapters/Nursing-Foundations/Previous-Year-Questions/Nursing-Foundations-Previous-Year-Questions-Index.md","pyq"),
            ("Chapters/Respiratory-System/External-Practice-MCQs/README.md","external"),
        ]:
            page.goto(base+"?"+urlencode({"doc":scoped_path}))
            ready(page)
            expect(page.locator(".compact-index")).to_have_attribute("data-scope",kind)
            expect(page.locator(".index-resource-group")).to_have_count(1)
            expect(page.locator(".index-resource-group")).to_have_attribute("data-kind",kind)
            expect(page.locator("#original-index")).not_to_have_attribute("open","")
            group=page.locator(".index-resource-group")
            group.locator(":scope > summary").click()
            assert group.locator(".index-link-list a[href]").evaluate_all("(els,kind)=>els.every(a=>{const p=new URL(a.href).searchParams.get('doc');return p&&indexLinkKind(p,getResourceMeta(p))===kind})",kind), scoped_path
            if kind=="external":
                expect(group.locator(".index-link-list a[href*=Medical-Surgical-Test-01-Imported-60]")).to_be_visible()
            no_overflow(page)
        page.goto(base+"?"+urlencode({"doc":"Chapters/Nursing-Foundations/Concepts/Nursing-Foundations-Topic-Coverage-Map.md"}))
        ready(page)
        expect(page.locator("#original-index a[href*='MCQs']").first).to_be_attached()
        expect(page.locator(".compact-index a[href*='MCQs']")).to_have_count(0)
        page.goto(base+"?"+urlencode({"doc":"Chapters/Respiratory-System/Revision/"}))
        ready(page)
        expect(page.locator(".file-card").first).to_be_visible()
        assert page.locator(".file-card").evaluate_all("(els)=>els.every(a=>new URL(a.href).searchParams.get('doc').includes('/Revision/'))")
        no_overflow(page)
        page.goto(base+"?"+urlencode({"doc":"Chapters/Respiratory-System/README.md"}))
        ready(page)
        verify_chapter_folders(page)
        original_index=page.locator("#original-index")
        if original_index.count():
            original_index.locator("summary").first.click()
        overview_img=page.locator('#content img[src*="respiratory-tract.svg"]').first
        overview_img.scroll_into_view_if_needed()
        page.wait_for_function("Array.from(document.querySelectorAll('#content img')).some(i => i.src.includes('/Chapters/Respiratory-System/Assets/respiratory-tract.svg') && i.complete && i.naturalWidth > 0)",timeout=30000)
        print("Chapter-relative README image resolved and decoded.",flush=True)
        page.goto(base + "?" + urlencode({"doc": sample}))
        ready(page)
        expect(page.locator("#content .difficulty-label[data-level=easy]").first).to_be_visible()
        expect(page.locator("#content .difficulty-label .difficulty-icon").first).to_have_attribute("aria-hidden","true")
        expect(page.locator(".quiz-config input[type=checkbox]")).to_be_checked()
        expect(page.get_by_role("button",name="Start timed practice")).to_have_attribute("data-ui-icon","timer")
        assert page.get_by_role("button",name="Start timed practice").bounding_box()["height"]>=44
        assert page.locator("#content details").count() >= 44
        assert page.locator("#content details[open]").count() == 0
        image = page.locator('#content img[src*="airway-zones.svg"]').first
        bank_context=page.locator('.mobile-bank-context')
        expect(bank_context).not_to_have_attribute('open','')
        bank_context.locator(':scope > summary').click()
        expect(bank_context.locator(".bank-practice-table")).to_be_visible()
        expect(bank_context.locator('.bank-practice-table tr[data-reference-kind="MCQ practice video"]').first).to_be_visible()
        expect(bank_context.locator('.bank-practice-table tr[data-reference-kind="Textbook / reference"]')).to_have_count(0)
        expect(page.locator(".bank-supporting-references")).not_to_have_attribute("open","")
        assert page.locator(".bank-supporting-references").evaluate("e=>e===e.parentElement.lastElementChild")
        expect(image).to_be_visible()
        image.scroll_into_view_if_needed()
        page.wait_for_function("Array.from(document.querySelectorAll('#content img')).some(i => i.src.includes('airway-zones.svg') && i.complete && i.naturalWidth > 0)", timeout=30000)
        bank_context.locator(':scope > summary').click()
        expect(bank_context).not_to_have_attribute('open','')
        expect(page.locator(".quiz-panel")).to_contain_text("44 questions available for practice")
        expect(page.locator("#content h1").first).to_have_text("Day 1 — Respiratory Anatomy & Physiology")
        page.get_by_role("button",name="Learn with instant feedback").click()
        expect(page.locator(".question-stem .difficulty-label[data-level=easy]")).to_be_visible()
        expect(page.get_by_role("button",name="Check answer")).to_have_attribute("data-ui-icon","check")
        expect(page.locator(".original-explanation")).to_have_count(0)
        page.locator("input[name=learn-choice][value=B]").check()
        expect(page.locator(".learn-feedback")).to_have_count(0)
        page.get_by_role("button",name="Check answer").click()
        expect(page.locator(".learn-feedback")).to_contain_text("Nice work")
        expect(page.locator(".original-explanation")).to_be_visible()
        expect(page.locator(".quiz-option.correct-choice")).to_contain_text("Correct answer")
        assert page.locator(".learn-feedback").evaluate("(e)=>getComputedStyle(e).animationName")=="learning-check"
        assert page.locator(".explanation-body").text_content().strip()==page.evaluate("""async()=>{const q=parseBank(await read(new URLSearchParams(location.search).get('doc'))).items[0];const h=document.createElement('div');h.innerHTML=DOMPurify.sanitize(marked.parse(q.explanation,{gfm:true}),{ADD_TAGS:['details','summary'],FORBID_TAGS:['style','iframe','form'],FORBID_ATTR:['style','srcset']});return h.textContent.trim()}""")
        page.get_by_role("button",name="Next question").click()
        expect(page.locator(".original-explanation")).to_have_count(0)
        key=page.evaluate("""async()=>parseBank(await read(new URLSearchParams(location.search).get('doc'))).items[1].key""")
        wrong=next(letter for letter in "ABCD" if letter!=key)
        page.locator(f"input[name=learn-choice][value={wrong}]").check()
        page.get_by_role("button",name="Check answer").click()
        expect(page.locator(".learn-feedback")).to_contain_text("Good effort")
        page.once("dialog",lambda dialog:dialog.accept())
        page.get_by_role("button",name="Exit learning").click()
        expect(page.locator("#content")).to_be_visible()
        print("V7 untimed feedback, original explanations, correct/incorrect choice and topic title passed.",flush=True)
        # Quick practice checks only five questions, without replacing saved timed attempts.
        page.get_by_role("button",name="Quick 5-question practice").click()
        expect(page.locator(".question-meta h3")).to_have_text("Question 1 / 5")
        for j in range(5):
            page.locator("input[name=learn-choice][value=B]").check()
            page.get_by_role("button",name="Check answer").click()
            page.get_by_role("button",name="Finish learning" if j==4 else "Next question").click()
        expect(page.locator(".result-heading")).to_have_text("Quick practice complete!")
        assert page.evaluate("routineCount(loadRoutine())")==7
        assert page.evaluate("(p)=>bankProgress(loadRoutine(),p).checked",sample)==7
        page.get_by_role("button",name="Back to study material").click()
        print("Quick practice length and seven unique checked questions tracked.",flush=True)
        assert page.evaluate("p=>{const r=readQuestionTimings(p).filter(x=>x.mode==='quick');return r.length===5&&r.every(x=>Number.isFinite(x.durationMs)&&x.durationMs>=0)}",sample)

        page.locator(".quiz-config input[type=number]").fill("10")
        page.get_by_role("button", name="Start timed practice").click()
        clock_ring=page.locator(".quiz-timer-ring")
        expect(clock_ring).to_be_visible()
        expect(clock_ring).to_have_attribute("data-urgency","normal")
        expect(clock_ring).to_have_attribute("role","timer")
        expect(clock_ring).to_have_attribute("aria-live","off")
        assert clock_ring.evaluate("e=>{const r=e.getBoundingClientRect();return Math.abs(r.width-r.height)<1&&r.width>=63&&getComputedStyle(e).backgroundImage.includes('conic-gradient')}")
        expect(page.locator("#content")).to_be_hidden()
        expect(page.locator(".original-explanation")).to_have_count(0)
        page.locator(".quiz-option input[value=B]").check()
        page.locator(".question-map>summary").click()
        page.get_by_role("button",name="Next →",exact=True).click()
        expect(page.locator(".question-map")).to_have_attribute("open","")
        expect(page.locator(".question-map button[data-index='1']")).to_have_attribute("aria-current","step")
        page.get_by_role("button",name="← Previous",exact=True).click()
        expect(page.locator(".question-map")).to_have_attribute("open","")
        expect(page.locator(".quiz-option input[value=B]")).to_be_checked()
        page.get_by_role("button",name="Clear answer",exact=True).click()
        expect(page.locator(".quiz-option input[value=B]")).not_to_be_checked()
        expect(page.get_by_role("button",name="Clear answer",exact=True)).to_be_focused()
        page.locator(".quiz-option input[value=B]").check()
        page.get_by_role("button", name="Bookmark").click()
        page.get_by_role("button", name="Submit test").click()
        expect(page.get_by_role("dialog")).to_be_visible()
        page.get_by_role("button", name="Keep practising").click()
        expect(page.locator(".quiz-option input[value=B]")).to_be_checked()
        page.get_by_role("button", name="Submit test").click()
        page.get_by_role("button", name="Submit and see results").click()
        expect(page.locator(".quiz-panel [role=status]")).to_contain_text("1 correct")
        expect(page.locator(".quiz-panel [role=status]")).to_contain_text("43 skipped")
        expect(page.locator(".attempt-duration")).to_contain_text("Time taken:")
        assert page.evaluate("p=>{const h=readHistoryRows().find(r=>r.path===p&&r.mode==='timed');const a=readQuestionTimings(p).filter(r=>r.mode==='timed'&&r.attemptId.startsWith(h.id+':'));return Number.isFinite(h.elapsedMs)&&h.elapsedMs>=0&&a.length===1&&a[0].outcome==='correct'&&Number.isFinite(a[0].durationMs)}",sample)
        expect(page.locator(".result-heading")).to_be_visible()
        expect(page.locator(".result-score")).to_contain_text("1.00 / 44")
        expect(page.locator(".result-score")).to_contain_text("2.3%")
        assert page.locator(".result-score strong").first.evaluate("e=>getComputedStyle(e).fontVariantNumeric.includes('tabular-nums')")
        expect(page.locator(".review-card").first.locator(".original-explanation")).to_be_visible()
        expect(page.locator(".review-card").first.locator(".answer-comparison")).to_contain_text("Your answer: B")
        expect(page.locator(".review-card").first.locator(".answer-comparison")).to_contain_text("Correct answer: B")
        expect(page.locator(".review-card").first.locator(".review-option.correct-choice")).to_contain_text("Your answer")
        # Compare the review's explanation with the exact parsed GitHub source block.
        original = page.evaluate("""async () => {
            const md = await read(new URLSearchParams(location.search).get('doc'));
            const q = parseBank(md).items[0], holder = document.createElement('div');
            holder.innerHTML=DOMPurify.sanitize(marked.parse(q.explanation,{gfm:true}),{ADD_TAGS:['details','summary'],FORBID_TAGS:['style','iframe','form'],FORBID_ATTR:['style','srcset']});
            return holder.textContent.trim();
        }""")
        assert page.locator(".review-card").first.locator(".explanation-body").text_content().strip()==original
        page.get_by_role("button",name="Incorrect (0)").click()
        expect(page.locator(".review-range")).to_have_text("No questions in this category.")
        page.get_by_role("button",name="Unanswered (43)").click()
        expect(page.locator(".review-card").first.locator(".answer-comparison")).to_contain_text("Not answered")
        page.get_by_role("button",name="All (44)").click()
        page.get_by_role("button",name="Next review page").click()
        expect(page.locator(".review-card").first).to_contain_text("Question 9 of 44")
        page.reload()
        expect(page.locator(".result-heading")).to_be_visible(timeout=30000)
        expect(page.locator(".result-score")).to_contain_text("1.00 / 44")
        page.get_by_role("button",name="Back to study material").click()
        expect(page.locator("#content")).to_be_visible()
        expect(page.get_by_role("button",name="Review saved result")).to_be_visible()
        print("Submit dialog, score percentage, source-exact answer review, review filters, pagination and saved result reload passed.",flush=True)
        # A second attempt checks the incorrect-answer review and negative net score.
        expect(page.locator(".quiz-config input[type=checkbox]")).to_be_checked()
        page.once("dialog", lambda dialog: dialog.accept())
        page.get_by_role("button",name="Start timed practice").click()
        page.locator(".quiz-option input[value=A]").check()
        timing=page.evaluate("p=>{const a=JSON.parse(localStorage.getItem('nursing-attempt-v1:'+p));return [a.deadline,a.durationMs,a.startedAt]}",sample)
        page.get_by_role("button",name="Save & exit").click()
        expect(page.locator(".quiz-timer-ring")).to_have_count(0)
        page.locator(".quiz-config input[type=checkbox]").uncheck()
        page.get_by_role("button",name="Resume saved attempt").click()
        expect(page.locator(".quiz-timer-ring")).to_be_visible()
        assert page.evaluate("p=>{const a=JSON.parse(localStorage.getItem('nursing-attempt-v1:'+p));return [a.deadline,a.durationMs,a.startedAt]}",sample)==timing
        expect(page.locator(".quiz-option input[value=A]")).to_be_checked()
        page.get_by_role("button",name="Submit test").click()
        page.get_by_role("button",name="Submit and see results").click()
        expect(page.locator(".result-score")).to_contain_text("-0.33 / 44")
        page.get_by_role("button",name="Incorrect (1)").click()
        expect(page.locator(".review-card")).to_have_count(1)
        expect(page.locator(".review-option.wrong-choice")).to_contain_text("Your answer")
        expect(page.locator(".review-option.correct-choice")).to_contain_text("Correct answer")
        expect(page.locator(".answer-comparison")).to_contain_text("Your answer: A")
        expect(page.locator(".answer-comparison")).to_contain_text("Correct answer: B")
        archived_scores=page.evaluate("(p)=>readHistoryRows().filter(r=>r.path===p&&r.mode==='timed').map(r=>r.score)",sample)
        assert len(archived_scores)==2 and abs(min(archived_scores)+1/3)<1e-8 and max(archived_scores)==1
        assert page.evaluate("(p)=>readHistoryRows().filter(r=>r.path===p&&r.mode==='learning').length",sample)==1
        print("Incorrect answer highlighting, negative marking, retained score history and saved attempt resume passed.",flush=True)
        # Learning mode must not replace the saved timed result.
        saved_before=page.evaluate("(p)=>localStorage.getItem('nursing-attempt-v1:'+p)",sample)
        page.get_by_role("button",name="Back to study material").click()
        page.get_by_role("button",name="Learn with instant feedback").click()
        page.locator("input[name=learn-choice][value=B]").check()
        page.get_by_role("button",name="Check answer").click()
        page.once("dialog",lambda dialog:dialog.accept())
        page.get_by_role("button",name="Exit learning").click()
        assert page.evaluate("(p)=>localStorage.getItem('nursing-attempt-v1:'+p)",sample)==saved_before
        page.once("dialog",lambda dialog:dialog.accept())
        page.get_by_role("button",name="Start timed practice").click()
        keys=page.evaluate("""async()=>parseBank(await read(new URLSearchParams(location.search).get('doc'))).items.map(q=>q.key)""")
        for i,key in enumerate(keys):
            page.locator(f".quiz-option input[value={key}]").check()
            assert page.locator(".original-explanation").count()==0
            assert page.locator(".learn-feedback").count()==0
            if i+1 in [11,22,33,44]:
                expect(page.locator(".practice-milestone")).to_be_visible()
                assert "correct" not in page.locator(".practice-milestone").text_content().lower()
            if i+1<len(keys):
                page.get_by_role("button",name="Next →",exact=True).click()
        expect(page.locator(".practice-milestone")).to_contain_text("All questions answered")
        page.get_by_role("button",name="Submit test").click()
        page.get_by_role("button",name="Submit and see results").click()
        expect(page.locator(".result-score")).to_contain_text("100.0%")
        expect(page.locator(".result-celebration")).to_be_visible()
        expect(page.locator(".result-hero > .study-celebration")).to_have_attribute("aria-hidden","true")
        expect(page.locator(".result-hero > .study-confetti")).to_have_count(1)
        page.reload()
        expect(page.locator(".result-heading")).to_be_visible(timeout=30000)
        expect(page.locator(".result-celebration")).to_have_count(0)
        expect(page.locator(".result-hero > .study-confetti")).to_have_count(0)
        assert page.evaluate("""()=>{const root=document.createElement('div');root.innerHTML='<p><strong>Difficulty:</strong> 🟢 Easy · Priority: IMPORTANT</p><p>Difficulty: 🟡 Medium</p><p>Difficulty: 🔴 Difficult</p><p>Medium is a clinical term.</p>';decorateQuestionDifficulty(root);return [...root.querySelectorAll('.difficulty-label')].map(x=>x.dataset.level).join(',')==='easy,medium,difficult'&&root.querySelectorAll('.difficulty-icon i').length===9&&root.lastElementChild.textContent==='Medium is a clinical term.'&&[...root.children].map(p=>p.textContent).join('|')==='Difficulty: Easy · Priority: IMPORTANT|Difficulty: Medium|Difficulty: Difficult|Medium is a clinical term.'}""")
        print("V11.9 explicit difficulty metadata, accessible icons and one-shot celebration passed.",flush=True)
        print("Learning preserves saved timed result, all four progress milestones, hidden timed answers and one-time result celebration passed.",flush=True)


        page.goto(base)
        page.reload()
        page.locator("#saved-panel > summary").click()
        expect(page.locator("#marks .saved-question-copy > a").first).to_contain_text("voice box")
        page.locator("#marks .saved-question-copy > a").first.click()
        ready(page)
        page.goto(base)
        history=page.locator("#test-history-panel")
        history.locator(":scope > summary").click()
        expect(history.locator(".attempt-duration").first).to_be_visible()
        history.locator(".timing-history > summary").click()
        expect(history.locator(".timing-history-row .question-time").first).to_be_visible()
        assert "questionKey=" in history.locator(".timing-history-row a").first.get_attribute("href")
        history.locator(".timing-history > summary").click()
        history.locator(":scope > summary").click()
        page.locator("#recent-panel > summary").click()
        expect(page.locator("#recent .recent-card").first).to_be_visible()
        expect(page.locator("#recent .recent-continue").first).to_have_text("Resume study →")
        expect(page.locator("#home .recent-labels, #home .recent-entry .study-tag, #home .recent-entry .tracked-resource-status")).to_have_count(0)
        heights=page.locator("#recent .recent-entry").evaluate_all("els=>els.map(e=>e.getBoundingClientRect().height)")
        assert max(heights)-min(heights)<=2
        no_overflow(page)
        # Actual Mermaid source, breadcrumb and source image fallback.
        flow = "Chapters/Nursing-Foundations/Concepts/01A-Nursing-Process-and-Care-Planning.md"
        page.goto(base + "?" + urlencode({"doc": flow}))
        ready(page)
        expect(page.locator("#breadcrumbs [aria-current=page]")).to_contain_text("Nursing process")
        expect(page.locator("#sections [aria-current=page]")).to_contain_text("Theory")
        expect(page.locator("#sections [aria-current=page] [data-role=theory-count]")).to_be_visible()
        expect(page.locator("#breadcrumbs a").first).to_have_text("Library")
        assert page.locator("#sections [aria-current=page]").evaluate("e=>getComputedStyle(e).overflowWrap")== "anywhere"
        assert page.locator("#content h2").first.evaluate("e=>getComputedStyle(e).overflowWrap")== "anywhere"
        expect(page.locator("#reading-chapter")).to_contain_text("Nursing Foundations")
        expect(page.locator("#reader-concept-videos")).to_have_attribute("open","")
        expect(page.locator("#reader-concept-videos .video-watch-link").first).to_be_visible()
        expect(page.locator("#sibling-nav")).to_be_visible()
        chart = page.locator(".flowchart-card").first
        chart.scroll_into_view_if_needed()
        expect(chart).to_have_attribute("data-diagram-state", "ready", timeout=90000)
        assert chart.locator(".flowchart-view img").evaluate("(i) => i.complete && i.naturalWidth > 0")
        no_overflow(page)
        # Validate all source Mermaid blocks and all staged image files, not just the sample.
        charts = json.loads((Path(tempfile.gettempdir())/"nursing-mermaid-audit.json").read_text(encoding="utf-8"))
        chart_errors = page.evaluate("""async (charts) => {
            const engine = await loadDiagramEngine(), failures = [];
            for (const item of charts) {
              try { await engine.parse(diagramSource(item.source)); }
              catch (e) { failures.push({document:item.document,error:String(e).slice(0,250)}); }
            }
            return failures;
        }""", charts)
        catalog = json.loads((site/"site-catalog.json").read_text(encoding="utf-8"))
        image_errors = page.evaluate("""async (assets) => {
            const failed = [];
            for (let i=0;i<assets.length;i+=12) {
              await Promise.all(assets.slice(i,i+12).map(path => new Promise(resolve => {
                const img = new Image();img.onload=()=>resolve();img.onerror=()=>{failed.push(path);resolve()};
                img.src='./media-cache/'+encodeRepoPath(path);
              })));
            }
            return failed;
        }""", catalog["assets"])
        report_path=site/"source-audit.json"
        report=json.loads(report_path.read_text(encoding="utf-8"))
        report.update({"mermaid_parse_failures":chart_errors,"image_decode_failures":image_errors,"mermaid_blocks_parsed":len(charts),"image_assets_decoded":len(catalog["assets"])})
        report_path.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
        print(f"VISUAL AUDIT: {len(charts)} Mermaid blocks parsed ({len(chart_errors)} failed), {len(catalog['assets'])} image assets decoded ({len(image_errors)} failed).",flush=True)
        for issue in (chart_errors+image_errors)[:15]: print("VISUAL SOURCE ISSUE:",issue,flush=True)
        page.route("https://raw.githubusercontent.com/**/airway-zones.svg", lambda route: route.abort())
        page.goto(base + "?" + urlencode({"doc": sample}))
        ready(page)
        fallback = page.locator('img[src*="airway-zones.svg"]').first
        fallback_context=page.locator('.mobile-bank-context')
        expect(fallback_context).not_to_have_attribute('open','')
        fallback_context.locator(':scope > summary').click()
        expect(fallback).to_be_visible()
        fallback.scroll_into_view_if_needed()
        page.wait_for_function("Array.from(document.querySelectorAll('#content img')).some(i => i.src.includes('media-cache') && i.src.includes('airway-zones.svg') && i.complete && i.naturalWidth > 0)", timeout=30000)
        page.unroute("https://raw.githubusercontent.com/**/airway-zones.svg")
        page.route("https://api.github.com/repos/**/contents/**", lambda route: route.abort())
        page.goto(base + "?" + urlencode({"doc":"Chapters/Nursing-Foundations/Concepts/"}))
        ready(page)
        expect(page.locator(".file-card").first).to_be_visible()
        assert page.locator(".reader-head").bounding_box()["height"]<370
        assert page.locator(".file-card:has(>.resource-question-count)").first.evaluate("e=>e.querySelector(':scope > div').getBoundingClientRect().width>e.getBoundingClientRect().width*.55")
        videos=page.locator("#reader-concept-videos")
        expect(videos).not_to_have_attribute("open","")
        videos.locator(":scope > summary").click()
        expect(videos.locator(".video-watch-link").first).to_be_visible()
        videos.locator(":scope > summary").click()
        expect(page.locator("#sections [aria-current=page]")).to_contain_text("Theory")
        expect(page.locator("#sections [aria-current=page] [data-role=theory-count]")).to_be_visible()
        page.unroute("https://api.github.com/repos/**/contents/**")
        print("Breadcrumb, active section, real Mermaid flowchart and image fallback passed.", flush=True)
        desktop.close()
        for width, height in [(320, 720), (360, 800), (390, 844), (430, 932), (768, 1024), (844, 390)]:
            ctx = browser.new_context(viewport={"width": width, "height": height}, is_mobile=True, has_touch=True, reduced_motion="reduce" if width==360 else "no-preference")
            mobile = ctx.new_page()
            mobile.goto(base)
            expect(mobile.locator("#daily-study .daily-action").first).to_be_visible(timeout=30000)
            if width==390:
                # Exact mobile Resume geometry that failed on deployed 12/26 build.
                restore_last=mobile.evaluate("()=>localStorage.getItem('nursing-last')")
                mobile.evaluate("()=>localStorage.setItem('nursing-last','Chapters/Respiratory-System/README.md')")
                mobile.goto(base+"?resume=1")
                expect(mobile.locator("#recent .recent-card").first).to_be_visible(timeout=30000)
                assert mobile.locator("#recent .recent-card").first.evaluate("e=>e.getBoundingClientRect().height<=170 && e.scrollWidth<=e.clientWidth+2"), "Mobile Resume card should fit its compact row"
                expect(mobile.locator("#recent .resource-question-count")).to_have_count(0)
                no_overflow(mobile)
                mobile.evaluate("v=>{if(v===null)localStorage.removeItem('nursing-last');else localStorage.setItem('nursing-last',v)}",restore_last)
                mobile.goto(base)
                expect(mobile.locator("#daily-study .daily-action").first).to_be_visible(timeout=30000)
            verify_daily_palette(mobile)
            assert mobile.locator(".hero-copy").evaluate("e=>getComputedStyle(e).animationName==='none'")
            assert mobile.locator("#theme").evaluate("e=>getComputedStyle(e).webkitTapHighlightColor==='rgba(0, 0, 0, 0)'")
            assert mobile.locator(".topbar nav > a, .topbar nav > details > summary").all_text_contents() == ["Home", "Library", "My Progress", "Metrics", "More"]
            expect(mobile.locator("#home-question-inventory")).to_have_count(0)
            expect(mobile.locator("#library")).to_be_hidden()
            expect(mobile.locator("#home #library")).to_have_count(0)
            expect(mobile.locator("#chapters .chapter")).to_have_count(0)
            for panel_id in ("#performance-panel","#daily-panel"):
                expect(mobile.locator(panel_id)).to_have_attribute("open","")
            for panel_id in ("#recent-panel","#saved-panel"):
                expect(mobile.locator(panel_id)).not_to_have_attribute("open","")
                expect(mobile.locator(panel_id+" > .study-panel-body")).to_be_hidden()
            no_overflow(mobile)
            if width<=600:
                expect(mobile.locator("#library-overview")).to_be_hidden()
                expect(mobile.locator("#performance-panel")).to_have_attribute("open","")
                expect(mobile.locator(".performance-period")).to_have_count(3)
                verify_ambient_cards(mobile,".performance-period",3)
                assert mobile.locator(".performance-period").evaluate_all("""cards=>{const labels=['Accuracy','Correct','Incorrect','Unanswered'];const rows=cards.map(c=>[...c.querySelectorAll('.period-badge')]);return cards.length===3&&rows.every(r=>r.map(x=>x.querySelector('.period-badge-label').textContent).join('|')===labels.join('|'))&&rows[0].every((x,i)=>rows.every(r=>Math.abs(r[i].getBoundingClientRect().top-x.getBoundingClientRect().top)<2&&Math.abs(r[i].getBoundingClientRect().height-x.getBoundingClientRect().height)<2&&getComputedStyle(r[i]).backgroundColor===getComputedStyle(x).backgroundColor))}""")
                expect(mobile.locator(".performance-detail")).to_have_count(0)
                print(f"V11.7 measured narrow hero at {width}: {mobile.locator('.hero').bounding_box()['height']:.1f}px",flush=True)
                assert mobile.locator(".hero").bounding_box()["height"]<=300
                assert mobile.locator(".hero-actions .cta").bounding_box()["height"]>=43
                assert mobile.locator(".hero-secondary").bounding_box()["height"]>=43
                assert mobile.locator("#performance-panel").bounding_box()["y"]>mobile.locator("#daily-study").bounding_box()["y"]
                assert mobile.evaluate("()=>{const a=document.querySelector('#performance-panel'),b=document.querySelector('#daily-panel'),w=document.querySelector('#weak-topics-panel'),h=document.querySelector('#test-history-panel');return b.nextElementSibling===a&&!!(a.compareDocumentPosition(w)&Node.DOCUMENT_POSITION_FOLLOWING)&&!!(w.compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING)}")
                assert mobile.locator(".daily-milestones").evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length")==2
                expect(mobile.locator(".daily-week-details")).to_have_attribute("open","")
                expect(mobile.locator(".study-day.today")).to_be_visible()
                expect(mobile.locator(".week-highlights .week-highlight")).to_have_count(3)
                verify_ambient_cards(mobile,".week-highlights .week-highlight",3)
                expect(mobile.locator(".week-summary-title")).to_have_text("Last 7 days")
                expect(mobile.locator(".week-summary-days")).to_contain_text("/ 7 days studied")
                expect(mobile.locator(".week-summary-count")).to_contain_text("MCQs studied")
                period_height=mobile.locator(".performance-periods").bounding_box()["height"]
                print("V12.10 measured performance grid height:",period_height,mobile.locator(".performance-period").evaluate_all("els=>els.map(e=>({height:e.getBoundingClientRect().height,width:e.getBoundingClientRect().width,display:getComputedStyle(e).display,badges:[...e.querySelectorAll('.period-badge')].map(b=>({height:b.getBoundingClientRect().height,text:b.innerText}))}))"),flush=True)
                assert period_height<=280, f"Performance grid height {period_height} exceeds 280px"
                assert mobile.locator("#home-performance").evaluate("e=>!e.innerText.toLowerCase().includes('graded')")
                assert mobile.locator(".daily-week-details").evaluate("e=>!e.innerText.toLowerCase().includes('graded') && e.scrollWidth<=e.clientWidth+2")
                expect(mobile.locator(".study-day.no-activity .week-idle-label").first).to_be_visible()
                expect(mobile.locator(".study-day.today .week-outcome")).to_have_count(4)
                mobile.locator(".daily-week-details>summary").tap()
                expect(mobile.locator(".study-day.today")).to_be_hidden()
                mobile.locator(".daily-week-details>summary").tap()
                expect(mobile.locator(".study-day.today")).to_be_visible()
                mobile.locator("#performance-panel>summary").tap()
                expect(mobile.locator("#home-performance")).not_to_be_visible()
                mobile.locator("#performance-panel>summary").tap()
                expect(mobile.locator("#home-performance")).to_be_visible()
                print(f"V11.7 compact mobile {width}: hero {mobile.locator('.hero').bounding_box()['height']:.0f}px, inventory {mobile.locator('#performance-panel').bounding_box()['height']:.0f}px.",flush=True)
                expect(mobile.locator("#nav-more")).not_to_have_attribute("open","")
                mobile.locator("#nav-more>summary").tap()
                expect(mobile.locator("#saved-link")).to_be_visible()
                mobile.locator("#nav-more>summary").tap()
                expect(mobile.locator("#saved-link")).not_to_be_visible()
                assert mobile.locator("#library-link").bounding_box()["height"]>=43
                assert mobile.locator(".topbar").bounding_box()["height"]<=120
                assert mobile.locator(".studio-nav").bounding_box()["y"] >= height-90
                bar=mobile.locator(".topbar").bounding_box()
                for selector in (".studio-brand",".studio-find","#theme"):
                    box=mobile.locator(selector).bounding_box()
                    assert bar["y"] <= box["y"] and box["y"]+box["height"] <= bar["y"]+bar["height"]+1

                mobile.locator("#nav-more>summary").tap()
                mobile.keyboard.press("Escape")
                expect(mobile.locator("#saved-link")).not_to_be_visible()
                if width==360:
                    assert mobile.locator(".hero-copy").evaluate("e=>getComputedStyle(e).animationName")== "none"
                mobile.evaluate("window.scrollTo(0,500)")
                assert abs(mobile.locator(".topbar").bounding_box()["y"])<=2
            if width<=600:
                for target in ("#daily-panel","#recent-panel","#saved-panel"):
                    panel=mobile.locator(target)
                    was_open=panel.get_attribute("open") is not None
                    panel.locator(":scope > summary").tap()
                    assert (panel.get_attribute("open") is not None)!=was_open
                    panel.locator(":scope > summary").tap()
            mobile.locator("#library-link").tap()
            expect(mobile.locator("#chapters .chapter").first).to_be_visible(timeout=30000)
            expect(mobile.locator("#home")).to_be_hidden()
            expect(mobile.locator("#library #library-overview")).to_be_visible()
            expect(mobile.locator("#mcq-total")).to_have_text(total_label)
            for kind in kinds:
                expect(mobile.locator("#question-count-"+kind)).to_have_text(mobile.evaluate("(n)=>n.toLocaleString('en-IN')",totals[kind]))
            if width<=600:
                assert mobile.locator(".stats").bounding_box()["height"]<=255
            expect(mobile.locator("#library-link")).to_have_attribute("aria-current","page")
            assert "?library=1" in mobile.url
            if width<=600:
                expect(mobile.locator("#library-filters")).to_be_hidden()
                assert mobile.locator(".library-toolbar").bounding_box()["height"]<=60
                mobile.locator("#library-panel-toggle").tap()
                expect(mobile.locator("#library-results")).to_be_hidden()
                mobile.locator("#library-search-toggle").tap()
                expect(mobile.locator("#library-results")).to_be_visible()
                expect(mobile.locator("#library-filters")).to_be_visible()
                assert mobile.locator("#library-search-toggle").bounding_box()["height"]>=44
                assert mobile.locator("#library-search-toggle").evaluate("e=>Math.abs(e.getBoundingClientRect().top-document.querySelector('#library-panel-toggle').getBoundingClientRect().top)<1")
                print(f"V12 compact mobile library and independent panels passed at {width}x{height}.",flush=True)
            assert mobile.locator("#library .library-toolbar").evaluate("e=>Math.abs(e.querySelector('h1').getBoundingClientRect().left-e.getBoundingClientRect().left)<2")
            assert mobile.locator("#library .library-toolbar .panel-icon").evaluate_all("els=>els.every(e=>e.getBoundingClientRect().width>=44&&e.getBoundingClientRect().height>=44)")
            print(f"V12.5 separate Library and expanded Home passed at {width}x{height}.",flush=True)
            if mobile.locator("#library-filters").is_hidden():
                mobile.locator("#library-search-toggle").tap()
            expect(mobile.locator(".chapter-card-details[open]")).to_have_count(0)
            mobile.locator("#search").fill("Respiratory")
            expect(mobile.locator("#chapters .chapter")).to_have_count(1)
            group=mobile.locator(".study-area-panel").first
            group.locator(":scope > summary").tap()
            expect(group.locator(".chapter-grid")).to_be_hidden()
            group.locator(":scope > summary").tap()
            card=mobile.locator(".chapter-card-details").first
            shortcuts=mobile.locator(".primary-chapter-links a")
            expect(shortcuts).to_have_count(4)
            for shortcut in shortcuts.all():
                expect(shortcut).to_be_visible()
                assert shortcut.bounding_box()["height"]>=43
            expect(card.locator(".chapter-links")).to_be_hidden()
            card.locator(":scope > summary").tap()
            expect(card.locator(".chapter-links")).to_be_visible()
            assert mobile.locator(".chapter-card-progress>a").first.bounding_box()["height"]>=43
            assert mobile.locator(".chapter-card-progress").first.bounding_box()["height"]<=100
            mobile.locator("#theme").tap()
            theme = mobile.locator("html").get_attribute("data-theme")
            mobile.reload()
            expect(mobile.locator("#chapters .chapter").first).to_be_visible(timeout=30000)
            assert mobile.locator("html").get_attribute("data-theme") == theme
            no_overflow(mobile)
            mobile.goto(base + "?" + urlencode({"doc": sample}))
            ready(mobile)
            no_overflow(mobile)
            expect(mobile.locator("#sections [aria-current=page]")).to_contain_text("MCQs")
            if width<=600:
                panels=("#reader-sections-panel","#reader-outline-panel","#reading-tools-panel")
                for i,panel_id in enumerate(panels):
                    icon=mobile.locator(f"#reader-panel-toggle-{i}")
                    panel=mobile.locator(panel_id)
                    expect(icon).to_have_attribute("aria-expanded","false")
                    expect(panel).to_be_hidden()
                    assert icon.bounding_box()["height"]>=44
                    icon.tap()
                    expect(icon).to_have_attribute("aria-expanded","true")
                    expect(panel).to_be_visible()
                    if i==0:
                        expect(mobile.locator("#breadcrumbs [aria-current=page]")).to_be_visible()
                        assert mobile.locator("#sections a").first.bounding_box()["height"]>=44
                    if i==2:
                        expect(mobile.locator("#toggle")).to_be_visible()
                        assert mobile.locator("#toggle").bounding_box()["height"]>=43
                        mobile.locator("#reading-size").select_option("large")
                        expect(mobile.locator("body")).to_have_attribute("data-reading-size","large")
                        mobile.locator("#reading-size").select_option("normal")
                    no_overflow(mobile)
                    icon.tap()
                    expect(panel).to_be_hidden()
                mobile.locator("#focus-study").tap()
                expect(mobile.locator("#focus-study")).to_have_attribute("aria-pressed","true")
                expect(mobile.locator("#reader-panel-toggle-0")).to_be_hidden()
                mobile.locator("#focus-study").tap()
                expect(mobile.locator("#focus-study")).to_have_attribute("aria-pressed","false")
                mobile.reload()
                ready(mobile)
                for panel_id in panels:
                    expect(mobile.locator(panel_id)).to_be_hidden()
                expect(mobile.locator(".practice-intro")).to_be_hidden()
                expect(mobile.locator(".mobile-bank-context")).not_to_have_attribute("open","")
                first_question=mobile.locator(".mobile-bank-context + h3")
                expect(first_question).to_be_visible()
                assert first_question.bounding_box()["y"]<height, "First MCQ must start in the initial viewport"
                mobile.locator(".mobile-bank-context > summary").tap()
                expect(mobile.locator(".mobile-bank-context h1")).to_be_visible()
                expect(mobile.locator(".bank-practice-table")).to_be_visible()
                expect(mobile.locator(".bank-practice-table a").first).to_be_visible()
                expect(mobile.locator(".bank-support-table")).to_be_hidden()
                assert mobile.locator(".bank-supporting-references").evaluate("e=>e===e.parentElement.lastElementChild")
                mobile.locator(".mobile-bank-context > summary").tap()
                mobile.locator("#reader-panel-toggle-1").tap()
                mobile.keyboard.press("Escape")
                expect(mobile.locator("#reader-outline-panel")).to_be_hidden()
                no_overflow(mobile)
            else:
                expect(mobile.locator("#breadcrumbs [aria-current=page]")).to_be_visible()
                for panel_id,inside in (("#reader-sections-panel","#sections"),("#reading-tools-panel","#toggle")):
                    panel=mobile.locator(panel_id)
                    summary=panel.locator(":scope > summary")
                    assert summary.bounding_box()["height"]>=44
                    expect(mobile.locator(inside)).to_be_visible()
                    summary.tap()
                    expect(mobile.locator(inside)).to_be_hidden()
                    summary.tap()
                    expect(mobile.locator(inside)).to_be_visible()
                expect(mobile.locator(".practice-intro")).to_be_visible()
            print(f"V12.3 reader controls and compact practice passed at {width}x{height}.",flush=True)
            mobile.clock.install()
            mobile.locator(".quiz-config input[type=number]").fill("1")
            mobile.get_by_role("button", name="Start timed practice").tap()
            ring=mobile.locator(".quiz-timer-ring")
            expect(ring).to_be_visible()
            expect(ring).to_have_attribute("data-urgency","critical")
            assert ring.evaluate("e=>{const r=e.getBoundingClientRect();return Math.abs(r.width-r.height)<1&&r.width>=55}")
            assert mobile.locator(".quiz-option").first.bounding_box()["height"] >= 51
            assert mobile.locator(".quiz-option").first.evaluate("e=>parseFloat(getComputedStyle(e).lineHeight)/parseFloat(getComputedStyle(e).fontSize)>=1.5")
            no_overflow(mobile)
            mobile.clock.fast_forward(30000)
            assert ring.evaluate("e=>{const n=parseFloat(e.style.getPropertyValue('--timer-fill'));return n>=45&&n<=55}")
            assert mobile.evaluate("p=>{const a=JSON.parse(localStorage.getItem('nursing-attempt-v1:'+p)),clock=timedClock(a.deadline,a.durationMs),t=document.querySelector('.quiz-timer-digits').textContent.split(':').map(Number);return Math.abs(t[0]*60+t[1]-clock.seconds)<=1}",sample)
            mobile.clock.fast_forward(31000)
            expect(mobile.locator(".quiz-timer-ring")).to_have_count(0)
            expect(mobile.locator(".quiz-panel [role=status]")).to_contain_text("44 skipped")
            assert mobile.evaluate("p=>{const h=readHistoryRows().find(r=>r.path===p&&r.mode==='timed');return h.elapsedMs===60000&&!readQuestionTimings(p).some(r=>r.attemptId.startsWith(h.id+':'))}",sample)
            assert mobile.evaluate("()=>performanceStudyStats(loadRoutine()).daily.unanswered")==44
            assert mobile.evaluate("()=>performanceStudyStats(loadRoutine()).daily.solved")==0
            expect(mobile.locator(".result-heading")).to_be_visible()
            expect(mobile.locator(".result-score")).to_contain_text("0.0%")
            if width<=600:
                assert mobile.locator(".result-hero").evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length")==1
            expect(mobile.locator(".review-card").first.locator(".original-explanation")).to_be_visible()
            no_overflow(mobile)
            if width <= 900:
                mobile.goto(base+"?metrics=1&chapter=Nursing-Foundations")
                expect(mobile.locator("#metrics-personal .history-month")).to_have_count(12)
                expect(mobile.locator("#metrics-personal .history-period")).to_have_count(3)
                no_overflow(mobile)
                expect(mobile.locator(".metric-chapter")).to_have_count(0)
                expect(mobile.locator("#metrics-list")).to_have_count(0)
                expect(mobile.locator("#metrics-totals .metric-tile")).to_have_count(7)
                verify_ambient_cards(mobile,"#metrics-totals .metric-tile",7)
                verify_mission_goal(mobile,inventory_at_start)
                no_overflow(mobile)
                expect(mobile.locator("#metrics-filter-panel")).to_be_hidden()
                icon=mobile.locator("#metrics-filter-toggle")
                expect(icon).to_have_attribute("aria-expanded","false")
                assert icon.bounding_box()["height"]>=44
                icon.tap()
                expect(mobile.locator("#metrics-filter-panel")).to_be_visible()
                assert mobile.locator("#metrics-chapter").bounding_box()["height"]>=43
                mobile.locator("#metrics-chapter").select_option("")
                verify_mission_goal(mobile,inventory_at_start)
                expect(mobile.locator('#metrics-totals [data-category=mcq] strong')).to_have_text(mobile.evaluate("(n)=>n.toLocaleString('en-IN')",totals["mcq"]))
                icon.tap()
                expect(mobile.locator("#metrics-filter-panel")).to_be_hidden()
                icon.tap()
                mobile.locator("#metrics-chapter").select_option("Nursing-Foundations")
                mobile.reload()
                expect(mobile.locator("#metrics-filter-panel")).to_be_hidden()
                expect(mobile.locator(".history-period")).to_have_count(3)
                no_overflow(mobile)
                assert mobile.locator(".history-periods").evaluate("e=>{const r=[...e.children].map(c=>c.getBoundingClientRect());return r.length===3&&Math.max(...r.map(x=>x.top))-Math.min(...r.map(x=>x.top))<2&&Math.max(...r.map(x=>x.width))-Math.min(...r.map(x=>x.width))<2}")
                assert mobile.locator("#metrics .metrics-totals").evaluate("e=>[...e.children].every(c=>c.getBoundingClientRect().width>0)")
                verify_month_outcomes(mobile)
                print(f"V12.6 aligned Metrics cards passed at {width}x{height}.",flush=True)
                print(f"V12.4 compact Metrics filter and activity cards passed at {width}x{height}.",flush=True)
                mobile.goto(base+"?progress=1&chapter=Nursing-Foundations")
                expect(mobile.locator("#progress-list .completion-chapter").first).to_be_visible(timeout=30000)
                if width<=600:
                    filter_icon=mobile.locator("#progress-filter-toggle")
                    expect(filter_icon).to_be_visible()
                    expect(filter_icon).to_have_attribute("aria-expanded","false")
                    expect(mobile.locator("#progress-filter-panel")).to_be_hidden()
                    expect(mobile.locator("#progress-filter-panel>summary")).to_be_hidden()
                    icon_box=filter_icon.bounding_box()
                    heading_box=mobile.locator(".progress-heading").bounding_box()
                    assert icon_box["width"]>=44 and icon_box["height"]>=44
                    assert abs(icon_box["x"]+icon_box["width"]-heading_box["x"]-heading_box["width"])<=2
                    filter_icon.tap()
                    expect(mobile.locator("#progress-chapter")).to_be_visible()
                    expect(mobile.locator("#progress-chapter")).to_have_value("Nursing-Foundations")
                    filter_icon.tap()
                    expect(mobile.locator("#progress-filter-panel")).to_be_hidden()
                    expect(mobile.locator("#progress-list .completion-chapter").first).to_be_visible()
                    filter_icon.tap()
                    mobile.locator("#progress-search").focus()
                    mobile.keyboard.press("Escape")
                    expect(mobile.locator("#progress-filter-panel")).to_be_hidden()
                    expect(filter_icon).to_be_focused()
                    filter_icon.tap()
                    expect(mobile.locator("#progress-chapter")).to_have_value("Nursing-Foundations")
                    no_overflow(mobile)
                    assert mobile.locator("#progress-filter-toggle").evaluate("e=>e.getBoundingClientRect().width>=44&&e.getBoundingClientRect().height>=44")
                    print(f"V12.1 compact progress filter icon passed at {width}x{height}.",flush=True)
                else:
                    expect(mobile.locator("#progress-filter-toggle")).to_be_visible()
                    expect(mobile.locator("#progress-filter-panel")).to_be_hidden()
                    mobile.locator("#progress-filter-toggle").tap()
                    expect(mobile.locator("#progress-chapter")).to_be_visible()
                for panel_id,inside in (("#progress-summary-panel","#progress-summary"),("#progress-filter-panel","#progress-chapter")):
                    panel=mobile.locator(panel_id)
                    summary=mobile.locator("#progress-filter-toggle") if panel_id=="#progress-filter-panel" else panel.locator(":scope > summary")
                    assert summary.bounding_box()["height"]>=44
                    summary.tap()
                    expect(mobile.locator(inside)).to_be_hidden()
                    expect(mobile.locator("#progress-list .completion-chapter").first).to_be_visible()
                    summary.tap()
                    expect(mobile.locator(inside)).to_be_visible()
                    no_overflow(mobile)
                print(f"V12 independent progress panels passed at {width}x{height}.",flush=True)
                expect(mobile.locator(".completion-chapter").first).not_to_have_attribute("open","")
                expand_chapter(mobile,"progress")
                verify_video_folders(mobile)
                expand_chapter(mobile,"progress")
                expect(mobile.locator(".completion-category[open]")).to_have_count(0)
                for section in ["theory","mcq","mock","pyq"]:
                    expect(mobile.locator(f".completion-category[data-kind={section}]")).to_have_count(1)
                expect(mobile.locator(".completion-resource")).to_have_count(0)
                mobile.locator(".completion-category[data-kind=theory]>summary").tap()
                expect(mobile.locator(".completion-category[data-kind=theory] .completion-resource").first).to_be_visible()
                expect(mobile.locator(".completion-category[data-kind=theory] .completion-resource [data-role=status]").first).to_have_text("Not started")
                expect(mobile.locator(".completion-category:not([data-kind=theory]) .completion-resource")).to_have_count(0)
                for section in ["theory","mcq","mock","pyq"]:
                    group=mobile.locator(f".completion-category[data-kind={section}]")
                    assert group.locator(":scope > summary").bounding_box()["height"]>=44
                    if group.get_attribute("open") is None:
                        group.locator(":scope > summary").tap()
                    expect(group.locator(".completion-resource").first).to_be_visible()
                    assert group.locator(".completion-resource").first.evaluate("e=>{const a=e.querySelector('.completion-resource-link').getBoundingClientRect(),c=e.querySelector('.completion-control').getBoundingClientRect();return c.left>=a.right-1&&Math.abs(c.top-a.top)<=1}")
                    assert group.locator(".completion-resource input").evaluate_all("(els,k)=>els.every(e=>studyFolderKind(progressCatalog.find(r=>r.path===e.dataset.progressPath)?.kind)===k)",section)
                    if width==360:
                        checkbox=group.locator(".completion-resource input").first
                        expect(group.locator(".completion-resource [data-role=status]").first).to_have_text("Not started")
                        checkbox.check()
                        expect(group.locator(".completion-resource [data-role=status]").first).to_have_text("Completed")
                        expect(group.locator(".completion-resource input").first).to_be_checked()
                        assert mobile.evaluate("p=>Object.hasOwn(loadCompletion(),p)",group.locator(".completion-resource input").first.get_attribute("data-progress-path"))
                        group.locator(".completion-resource input").first.uncheck()
                        expect(group.locator(".completion-resource input").first).not_to_be_checked()
                        expect(group.locator(".completion-resource [data-role=status]").first).to_have_text("Not started")
                        assert group.locator(".completion-resources").evaluate("e=>getComputedStyle(e).animationName")== "none"
                    group.locator(":scope > summary").tap()
                    expect(group.locator(".completion-resource").first).not_to_be_visible()
                    no_overflow(mobile)
                mobile.locator("#progress-kind").select_option("mcq")
                expect(mobile.locator(".completion-chapter").first).not_to_have_attribute("open","")
                expand_folders(mobile,"progress","mcq")
                expect(mobile.locator(".completion-category[data-kind=mcq] .completion-resource").first).to_be_visible()
                expect(mobile.locator(".completion-category[data-kind=theory]")).to_have_count(0)
                no_overflow(mobile)
                print("V11.6 mobile disclosures and isolated progress categories passed.",flush=True)
                assert mobile.locator("#progress-chapter").bounding_box()["height"]>=43
                no_overflow(mobile)
            if width in (320,390):
                mobile.goto(base+"?"+urlencode({"doc":"Chapters/Nursing-Foundations/Previous-Year-Questions/"}))
                ready(mobile)
                expect(mobile.locator("#unified-pyq")).to_be_visible()
                mobile.locator("#unified-pyq").get_by_role("searchbox",name="Search previous year questions").fill("Cheyne")
                expect(mobile.locator('.unified-pyq-card[data-source-path$="03C-Respiration-Reported-Evidence.md"]').first).to_be_visible()
                no_overflow(mobile)
            if width == 320:
                mobile.goto(base+"?"+urlencode({"doc":"Chapters/Nursing-Foundations/Previous-Year-Questions/01-Nursing-Process-Reported-Evidence.md"}))
                ready(mobile)
                expect(mobile.locator(".pyq-card").first).to_be_visible()
                no_overflow(mobile)
                mobile.goto(base + "?" + urlencode({"doc": flow}))
                ready(mobile)
                small_chart=mobile.locator(".flowchart-card").first
                small_chart.scroll_into_view_if_needed()
                expect(small_chart).to_have_attribute("data-diagram-state", "ready", timeout=90000)
                no_overflow(mobile)
                expect(mobile.locator(".reading-location")).to_be_hidden()
                assert mobile.locator(".topbar").evaluate("e=>getComputedStyle(e).position")== "sticky"
                mobile.locator("#reader-panel-toggle-0").tap()
                expect(mobile.locator(".reading-location")).to_be_visible()
                assert mobile.locator(".reading-location").evaluate("e=>getComputedStyle(e).position==='static'")
                mobile.locator("#reader-panel-toggle-0").tap()

            mobile.goto(base+"?"+urlencode({"doc":"Chapters/Nursing-Foundations/README.md"}))
            ready(mobile)
            verify_chapter_folders(mobile)
            print(f"V11.8 chapter index isolated closed folders and 44px targets at {width}x{height}.",flush=True)
            print(f'Touch layout {width}x{height}: search, theme persistence, reader controls, quiz targets and timer passed.', flush=True)
            ctx.close()
        # Audit each chapter landing page from the checked-out candidate, not moving main.
        inventory=json.loads((site/"study-metrics.json").read_text(encoding="utf-8"))
        for width,height in [(1440,900),(390,844)]:
            audit=browser.new_context(viewport={"width":width,"height":height},is_mobile=width<600,has_touch=width<600,reduced_motion="reduce")
            audit.route("https://raw.githubusercontent.com/**/*.md", lambda route: route.abort())
            audit_page=audit.new_page()
            for chapter_record in inventory["chapters"]:
                chapter_path="Chapters/"+chapter_record["id"]+"/README.md"
                audit_page.goto(base+"?"+urlencode({"doc":chapter_path}),wait_until="domcontentloaded")
                ready(audit_page)
                expect(audit_page.locator("#reader-title")).not_to_have_text("")
                assert audit_page.evaluate("()=>document.title.startsWith(document.querySelector('#reader-title').textContent)"), chapter_path
                expect(audit_page.locator(".index-resource-group[open]")).to_have_count(0)
                expect(audit_page.locator(".outline-card")).not_to_have_attribute("open","")
                topic_panel=audit_page.locator(".chapter-topic-disclosure")
                if topic_panel.count():
                    expect(topic_panel).not_to_have_attribute("open","")
                    for link in audit_page.locator(".chapter-destination-list a").all():
                        assert link.bounding_box()["height"]>=44, chapter_path
                    topic_panel.locator(":scope > summary").click()
                for summary in audit_page.locator(".index-resource-group > summary").all():
                    assert summary.bounding_box()["height"]>=44, chapter_path
                if topic_panel.count():
                    topic_panel.locator(":scope > summary").click()
                no_overflow(audit_page)
                print(f"V11.9 chapter heading and disclosure audit {width}x{height}: {chapter_record['id']}",flush=True)
            assert audit_page.evaluate("""()=>{const host=document.createElement('div');addStudyCelebration(host,true);return host.querySelector('.study-celebration')?.getAttribute('aria-hidden')==='true'&&!host.querySelector('.study-confetti')}""")
            # External practice: read the checked-out candidate, never unpublished main.
            external_folder="Chapters/Respiratory-System/External-Practice-MCQs/"
            audit_page.goto(base+"?"+urlencode({"doc":external_folder}),wait_until="domcontentloaded")
            ready(audit_page)
            expect(audit_page.locator("#reader-title")).to_have_text("External Practice Tests")
            expect(audit_page.locator("#sections a[data-study-section=External-Practice-MCQs]")).to_have_attribute("aria-current","page")
            expect(audit_page.locator(".file-card")).to_have_count(3)
            no_overflow(audit_page)
            audit_page.goto(base+"?"+urlencode({"doc":"Chapters/Respiratory-System/External-Practice-MCQs/Respiratory-High-Yield-External-Test-03-30.md"}),wait_until="domcontentloaded")
            ready(audit_page)
            expect(audit_page.locator("#practice[data-scoreable=true]")).to_be_visible()
            expect(audit_page.locator("#practice")).to_contain_text("30 questions available for practice.")
            no_overflow(audit_page)
            audit_page.goto(base+"?"+urlencode({"doc":"Chapters/Respiratory-System/External-Practice-MCQs/New-Heights-Academy-External-Test-02-50-Answer-Companion.md"}),wait_until="domcontentloaded")
            ready(audit_page)
            expect(audit_page.locator("#practice")).to_have_count(0)
            no_overflow(audit_page)
            print(f"External practice candidate category, 30-question quiz and read-only companion passed at {width}x{height}.",flush=True)

            # Versioned Informatics bank: preserve old path, original attempts and saved questions.
            legacy_path="Chapters/Professional-Ethics-Law-and-Informatics/MCQs/08-Electronic-Medication-Administration-and-Barcode-Safety-16-MCQs.md"
            current_path="Chapters/Professional-Ethics-Law-and-Informatics/MCQs/08-Electronic-Medication-Administration-and-Barcode-Safety-16-MCQs-v2.md"
            previous=next(r for r in inventory["historicalRecords"] if r["path"]==legacy_path)
            active=next(r for c in inventory["chapters"] for r in c["records"] if r["path"]==current_path)
            assert previous["slots"]==active["slots"]==16
            assert not any(r["path"]==legacy_path for c in inventory["chapters"] for r in c["records"])
            audit_page.goto(base+"?"+urlencode({"doc":legacy_path}),wait_until="domcontentloaded")
            ready(audit_page)
            expect(audit_page.locator(".version-notice")).to_contain_text("Historical bank")
            expect(audit_page.get_by_role("button",name="Start timed practice",exact=True)).to_have_count(0)
            fixture=audit_page.evaluate("""async p=>{
              const items=parseBank(await read(p)).items,q=items[6],d=emptyRoutine(),day=localDay();
              updateRoutine(d,p,items,{[q.id]:'B'},day);
              d.banks[p].questions[practiceKey(q)].due=day;
              localStorage.setItem(routineKey,JSON.stringify(d));
              localStorage.setItem(completionKey,JSON.stringify({[p]:{slots:items.length,signature:bankSignature(items),at:new Date().toISOString()}}));
              localStorage.setItem('nursing-marks-v1',JSON.stringify([{path:p,stem:q.stem}]));
              const attempt={signature:bankSignature(items),selected:{[q.id]:'B'},at:6,deadline:Date.now()+600000,penalty:0,finished:false};
              localStorage.setItem('nursing-attempt-v1:'+p,JSON.stringify(attempt));
              return {signature:attempt.signature,stem:q.stem,history:localStorage.getItem(routineKey),completion:localStorage.getItem(completionKey),marks:localStorage.getItem('nursing-marks-v1')};
            }""",legacy_path)
            assert fixture["signature"]==previous["signature"]
            audit_page.reload(wait_until="domcontentloaded")
            ready(audit_page)
            expect(audit_page.get_by_role("button",name="Resume saved attempt",exact=True)).to_be_visible()
            expect(audit_page.get_by_role("button",name="Revise due questions",exact=True)).to_be_visible()
            expect(audit_page.locator(".version-notice")).to_contain_text("Historical progress: 1 / 16 checked")
            audit_page.get_by_role("button",name="Resume saved attempt",exact=True).click()
            expect(audit_page.locator(".question-stem")).to_contain_text(fixture["stem"])
            audit_page.goto(base+"?"+urlencode({"doc":current_path}),wait_until="domcontentloaded")
            ready(audit_page)
            expect(audit_page.locator(".version-notice")).to_contain_text("Current version")
            expect(audit_page.get_by_role("button",name="Start timed practice",exact=True)).to_be_visible()
            expect(audit_page.get_by_role("button",name="Resume saved attempt",exact=True)).to_have_count(0)
            assert audit_page.evaluate("""({p,q,f})=>{
              const saved=JSON.parse(localStorage.getItem('nursing-attempt-v1:'+p));
              return saved?.signature===f.signature&&saved.selected['7-6']==='B'
                &&localStorage.getItem('nursing-attempt-v1:'+q)===null
                &&localStorage.getItem(routineKey)===f.history
                &&localStorage.getItem(completionKey)===f.completion
                &&localStorage.getItem('nursing-marks-v1')===f.marks
                &&!progressCatalog.some(r=>r.path===p)&&progressCatalog.some(r=>r.path===q);
            }""",{"p":legacy_path,"q":current_path,"f":fixture})
            audit_page.goto(base+"?"+urlencode({"doc":legacy_path,"question":fixture["stem"],"session":"saved"}),wait_until="domcontentloaded")
            # Saved-question deep links enter learning immediately; the source notes are intentionally hidden.
            expect(audit_page.locator("#status")).to_have_text(__import__("re").compile(r"^Live source"),timeout=30000)
            expect(audit_page.locator("#practice[data-view=practice][data-learning=true]")).to_be_visible()
            expect(audit_page.locator("#content")).to_be_hidden()
            expect(audit_page.locator(".question-stem")).to_contain_text(fixture["stem"])
            assert audit_page.evaluate("(p)=>JSON.parse(localStorage.getItem('nursing-attempt-v1:'+p)).selected['7-6']==='B'",legacy_path)
            no_overflow(audit_page)
            print(f"Informatics versioned bank history, saved attempt, bookmark, revision and inventory passed at {width}x{height}.",flush=True)
            # Study insights: independently exercise new UI with synthetic, browser-local data.
            audit_page.goto(base+"?"+urlencode({"doc":sample}),wait_until="domcontentloaded")
            ready(audit_page)
            fixture2=audit_page.evaluate("""async p=>{
              const items=parseBank(await read(p)).items,d=emptyRoutine(),day=localDay();
              const answers=Object.fromEntries(items.slice(0,5).map(q=>[q.id,[...'ABCD'].find(a=>a!==q.key)]));
              updateRoutine(d,p,items,answers,day);
              localStorage.setItem(routineKey,JSON.stringify(d));
              const attempt={signature:bankSignature(items),selected:{[items[0].id]:items[0].key},at:0,deadline:Date.now()+600000,penalty:0,finished:true};
              localStorage.setItem('nursing-attempt-v1:'+p,JSON.stringify(attempt));
              return {counts:difficultyCounts(items),attempt:JSON.stringify(attempt)};
            }""",sample)
            audit_page.reload(wait_until="domcontentloaded")
            ready(audit_page)
            difficulty=audit_page.get_by_role("combobox",name="Learning difficulty")
            expect(difficulty.locator("option[value=all]")).to_have_text(f"All ({fixture2['counts']['all']})")
            expect(difficulty.locator("option[value=easy]")).to_have_text(f"Easy ({fixture2['counts']['easy']})")
            difficulty.select_option("easy")
            audit_page.get_by_role("button",name="Learn with instant feedback").click()
            expect(audit_page.locator(".question-meta h3")).to_have_text(f"Question 1 / {fixture2['counts']['easy']}")
            expect(audit_page.locator(".question-stem .difficulty-label[data-level=easy]")).to_be_visible()
            audit_page.get_by_role("button",name="Exit learning").click()
            assert audit_page.evaluate("(p)=>readHistoryRows().filter(r=>r.path===p&&r.completedAt===null&&r.score===1).length",sample)==1
            assert audit_page.evaluate("(p)=>localStorage.getItem('nursing-attempt-v1:'+p)",sample)==fixture2["attempt"]
            audit_page.goto(base,wait_until="domcontentloaded")
            weak=audit_page.locator("#weak-topics-panel")
            score_history=audit_page.locator("#test-history-panel")
            for theme in ("light","dark"):
                audit_page.evaluate("(t)=>localStorage.setItem('nursing-theme',t)",theme)
                audit_page.reload(wait_until="domcontentloaded")
                expect(audit_page.locator("html")).to_have_attribute("data-theme",theme)
                for panel in (audit_page.locator("#weak-topics-panel"), audit_page.locator("#test-history-panel")):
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
                no_overflow(audit_page)
                print(f"Compact study insights {theme} {width}x{height}: collapsed defaults, count, color, size and reversible disclosure passed.",flush=True)
            expect(weak).to_contain_text("0 / 5 correct")
            expect(score_history).to_contain_text("Date not recorded")
            expect(score_history).to_contain_text("Duration unavailable")
            expect(score_history).to_contain_text("Score 1.00 / 44")
            score_history.locator(":scope > .study-panel-body > .insight-filter select").select_option("Mock test")
            expect(score_history).to_contain_text("No saved session scores yet")
            score_history.locator(":scope > .study-panel-body > .insight-filter select").select_option("MCQ practice")
            expect(score_history).to_contain_text("Score 1.00 / 44")
            no_overflow(audit_page)
            weak.get_by_role("link",name="Practise this topic").click()
            expect(audit_page.locator("#practice[data-view=practice][data-learning=true]")).to_be_visible(timeout=30000)
            expect(audit_page.locator(".question-meta h3")).to_have_text("Question 1 / 5")
            no_overflow(audit_page)
            print(f"Weak topic direct practice, difficulty counts/filter, archived legacy score and category history passed at {width}x{height}.",flush=True)
            audit.close()
        browser.close()
        print("Desktop/mobile integration, real diagram, hidden answers, score, bookmark reload, and timer expiry passed.", flush=True)
finally:
    server.shutdown()
    server.server_close()
