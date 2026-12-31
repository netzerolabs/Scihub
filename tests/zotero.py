"""Integration test with disposable Desktop and Web API fixtures, no credentials."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from tempfile import TemporaryDirectory
import sys, json, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
import launch, zotero_bridge
from reportlab.pdfgen.canvas import Canvas
revision=1
def fixture(path):
    if 'children' in path:
        return [dict(key=k,version=revision,data=dict(itemType='attachment',filename=k+'.pdf',mtime=revision,contentType='application/pdf')) for k in ['PDFK0001','PDFK0002']]
    if 'top' in path:
        return [dict(key='BK123456',version=revision,data=dict(itemType='book',title='Địa lý '+str(revision),date='2020',creators=[dict(creatorType='author',name='Ngô Văn A')]),citation='(Ngô, 2020)',bib='<i>Địa lý</i> 2020',bibtex='@book{ngo2020,title={Dia ly}}')]
    return dict(data=dict(itemType='attachment',contentType='application/pdf'))
class Desktop(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        self.send_response(200);self.end_headers()
        self.wfile.write((file.as_uri() if self.path.endswith('/url') else json.dumps(fixture(self.path))).encode())
def web(route):
    req=route.request
    headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization'}
    if req.method=='OPTIONS':return route.fulfill(status=204,headers=headers)
    assert req.headers.get('authorization')=='Bearer test-only'
    if req.url.endswith('PDFK0002/file') and revision==3:return route.fulfill(status=404,headers=headers)
    if req.url.endswith('/file'):return route.fulfill(body=file.read_bytes(),content_type='application/pdf',headers=headers)
    route.fulfill(json=fixture(req.url),headers=headers)
def run(page,mode):
    page.goto('http://127.0.0.1:8765/')
    page.locator('[data-a=go9]').click()
    page.locator('main select').first.select_option(mode)
    if mode=='web':
        page.fill('[name=uid]','123')
        page.fill('[name=token]','test-only')
    page.get_by_text('Đồng bộ từ Zotero',exact=True).click()
    page.wait_for_selector('text=Đã đồng bộ xong' if revision!=3 else 'text=Đã lưu phần đọc được')
    print(page.locator('main [role=status]').first.inner_text())
    records=page.evaluate('state.books')
    assert len(records)==2 and records[0]['zBib']=='Địa lý 2020'
    assert 'test-only' not in page.evaluate('backupBlob().then(b=>b.text())')
    return records
if __name__=='__main__':
    os.chdir(root)
    with TemporaryDirectory() as d,sync_playwright() as pw:
        file=Path(d)/'Mẫu.pdf'
        pdf=Canvas(str(file));pdf.drawString(10,100,'PDF');pdf.save()
        for server in (ThreadingHTTPServer(('127.0.0.1',0),Desktop),ThreadingHTTPServer(('127.0.0.1',8765),launch.StaticApp)):
            if server.server_port!=8765:zotero_bridge.BASE='http://127.0.0.1:%s/api/users/0/'%server.server_port
            Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        p=b.new_page(viewport={'width':1400,'height':900});p.set_default_timeout(7000)
        p.on('pageerror',lambda e:print('ERROR',e))
        assert p.request.get('http://127.0.0.1:8765/zotero/items/top').status==403
        assert p.request.get('http://127.0.0.1:8765/zotero/items/top',headers={'Origin':'https://example.org','X-Scihub':'zotero'}).status==403
        before=run(p,'desktop');assert before==run(p,'desktop')
        p.locator('[data-a=go1]').click();p.locator('[data-a=info]').first.click()
        assert 'Địa lý 2020' in p.inner_text('dialog')
        p.context.grant_permissions(['clipboard-read','clipboard-write'])
        p.locator('dialog [data-a=citeZ]').click()
        p.wait_for_selector('text=Đã sao chép')
        assert p.evaluate('navigator.clipboard.readText()')=='(Ngô, 2020)'
        p.locator('dialog [data-a=edit]').click();p.fill('[name=title]','Sửa trên máy');p.click('#editor .primary')
        p.wait_for_selector('dialog',state='hidden')
        revision=2
        after=run(p,'desktop')
        assert before[0]['id']==after[0]['id'] and after[0]['title']=='Sửa trên máy' and after[1]['title']=='Địa lý 2'
        p.get_by_text('Mở kho Zotero').click();p.locator('[data-a=read]').first.click();p.wait_for_selector('canvas')
        other=b.new_page(viewport={'width':1400,'height':900});other.set_default_timeout(6000)
        other.goto('http://127.0.0.1:8765/');other.wait_for_selector('.stats');assert other.evaluate('state.books.length')==0
        other.route('https://api.zotero.org/**',web)
        new=run(other,'web');assert new==run(other,'web')
        assert new[0]['title']=='Địa lý 2'
        revision=3
        partial=run(other,'web')
        assert partial[1]['zRevision']==new[1]['zRevision']
        assert partial[0]['zRevision']!=new[0]['zRevision']
        assert other.evaluate("get(state.books[1].id).then(b=>b.size)")>0
        print('PASS')
