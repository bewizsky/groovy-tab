"""Real Chromium extension test. Set CHROME_BIN; requires Python Playwright."""
import os,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent/'extension'
with tempfile.TemporaryDirectory() as profile,sync_playwright() as pw:
    ctx=pw.chromium.launch_persistent_context(profile,executable_path=os.environ['CHROME_BIN'],headless=True,viewport={'width':1440,'height':900},ignore_default_args=['--disable-extensions'],args=[f'--disable-extensions-except={root}',f'--load-extension={root}'])
    p=ctx.new_page(); errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.goto('chrome://newtab/')
    p.get_by_role('heading',name='My desktop').wait_for(timeout=10000)
    a=p.locator('article.clock'); neighbor=p.locator('article.note')
    def coords(node):return node.evaluate('(el)=>[parseInt(el.style.left),parseInt(el.style.top)]')
    ax,ay=coords(a); old=coords(neighbor)
    title=a.locator('.draggable-title'); title.scroll_into_view_if_needed()
    def gesture(target,dx,dy):
        r=target.bounding_box(); x=r['x']+r['width']/2;y=r['y']+r['height']/2
        p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+dx,y+dy,steps=9);p.mouse.up()
    gesture(title,65,41)
    assert coords(a)[0]>ax and coords(a)[1]>ay and coords(neighbor)==old
    moved=coords(a)
    p.get_by_role('button',name='Zoom out').click()
    assert coords(a)==moved
    p.get_by_role('button',name='Fit all').click()
    p.get_by_role('button',name='Arrange').click()
    h=a.locator('.resize-drag'); h.scroll_into_view_if_needed()
    before=a.evaluate('(el)=>parseInt(el.style.width)')
    gesture(h,36,22)
    assert a.evaluate('(el)=>parseInt(el.style.width)')>before
    p.reload(); p.get_by_role('heading',name='My desktop').wait_for()
    assert coords(a)==moved and coords(neighbor)==old
    assert not errors,errors
    print('PASS: real Chrome new tab, free placement, zoom, free resizing, and reload persistence.')
    ctx.close()
