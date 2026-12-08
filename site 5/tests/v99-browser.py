from playwright.sync_api import sync_playwright
from pathlib import Path
import re
root=Path(__file__).resolve().parent.parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('<body style="background:#151a20;color:white;font-family:Arial"><main id="cards"></main></body>')
 page.add_style_tag(content=re.search(r'<style>(\.pp97-grid[^<]+)</style>',(root/'index.html').read_text()).group(1));page.add_script_tag(content=(root/'pp97-tt.js').read_text())
 page.evaluate('''()=>{const now=Date.now();const m={id:'m',tournament:'Setka Cup',date:new Date(now-60000).toISOString(),status:'live',bestOf:5,sides:[{id:1,name:'Martin Long Name',score:2},{id:2,name:'Pavel Long Name',score:1}]};const h=Array.from({length:12},(_,i)=>({...m,id:'h'+i,date:new Date(now-(i+2)*86400000).toISOString(),status:'finished',winnerId:1,sides:[{...m.sides[0],score:3},{...m.sides[1],score:1}]}));PP97TT.cards(document.querySelector('#cards'),[m],[],false,h)}''')
 for width in [390,800,1440]:
  page.set_viewport_size({'width':width,'height':900});assert page.locator('.pp97-card').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');assert page.locator('.pp97-sides h2').all_text_contents()==['2','1']
 page.locator('summary').click();assert page.locator('details').evaluate('(e)=>e.open');assert '12 results' in page.locator('details').inner_text();assert not errors;page.screenshot(path='/mnt/data/V99_table_tennis_preview.png');b.close()
print('V98 actual match-card renderer: mobile, tablet, desktop and expanded analysis passed')
