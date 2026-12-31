"""Read-only adapter for Zotero Desktop. No arbitrary URLs or client-supplied paths."""
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import Request, build_opener, ProxyHandler, HTTPRedirectHandler, url2pathname
from urllib.error import HTTPError, URLError
import json
import re
import shutil

BASE = 'http://127.0.0.1:23119/api/users/0/'
ORIGIN = 'http://127.0.0.1:8765'

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def read(path):
    client = build_opener(ProxyHandler({}), NoRedirect())
    req = Request(BASE + path, headers={'Zotero-API-Version':'3'})
    with client.open(req, timeout=60) as response:
        return response.read()

def send(handler, kind, length):
    handler.send_response(200)
    handler.send_header('Content-Type',kind)
    handler.send_header('Content-Length',str(length))
    handler.send_header('Cache-Control','no-store')
    handler.send_header('X-Content-Type-Options','nosniff')
    handler.send_header('Cross-Origin-Resource-Policy','same-origin')
    handler.end_headers()

def get_pdf(handler, key):
    item = json.loads(read('items/'+key))['data']
    if item.get('itemType')!='attachment' or item.get('contentType')!='application/pdf':
        return handler.send_error(415)
    url = urlsplit(read('items/'+key+'/file/view/url').decode().strip())
    if url.scheme!='file' or url.netloc not in ('','localhost') or url.path.startswith('//'):
        return handler.send_error(403)
    path=Path(url2pathname(url.path))
    if not path.is_absolute() or path.suffix.lower()!='.pdf' or not path.is_file():
        return handler.send_error(404)
    with path.open('rb') as f:
        if b'%PDF-' not in f.read(1024):
            return handler.send_error(415)
        f.seek(0)
        send(handler,'application/pdf',path.stat().st_size)
        shutil.copyfileobj(f,handler.wfile)

def serve(handler):
    headers=handler.headers
    if (headers.get('Host')!='127.0.0.1:8765' or headers.get('Origin',ORIGIN)!=ORIGIN
        or headers.get('Sec-Fetch-Site','same-origin')!='same-origin' or headers.get('X-Scihub')!='zotero'):
        return handler.send_error(403)
    url=urlsplit(handler.path)
    path=url.path[len('/zotero/'):]
    try:
        pdf=re.fullmatch(r'items/([A-Z0-9]{8})/file',path)
        if pdf:
            return get_pdf(handler,pdf.group(1))
        if not re.fullmatch(r'items/(top|[A-Z0-9]{8}/children)',path):
            return handler.send_error(404)
        params=parse_qs(url.query)
        allowed={'limit':r'25','start':r'[0-9]{1,8}','style':r'apa|ieee|chicago-author-date|vancouver',
                 'include':r'data(,citation,bib,bibtex)?','sort':r'dateAdded','direction':r'asc'}
        if any(k not in allowed or len(v)!=1 or not re.fullmatch(allowed[k],v[0]) for k,v in params.items()):
            return handler.send_error(400)
        records=json.loads(read(path+'?'+urlencode(params,doseq=True)))
        # Never expose local file paths or unrelated attachment notes to the page.
        result=[]
        for r in records:
            d=r.get('data',{})
            if d.get('itemType') in ('note','annotation'):
                result.append({'data':{'itemType':d['itemType']}})
                continue
            data={k:d[k] for k in ('title','itemType','creators','date','publisher','publicationTitle','DOI',
                 'ISBN','ISSN','language','contentType','filename','mtime','md5','tags','version') if k in d}
            result.append({**{k:r[k] for k in ('key','version','bib','bibtex','citation') if k in r},'data':data})
        body=json.dumps(result).encode()
        send(handler,'application/json',len(body))
        handler.wfile.write(body)
    except HTTPError as e:
        handler.send_error(e.code if 400<=e.code<600 else 502)
    except (URLError,OSError,ValueError,KeyError,TypeError):
        handler.send_error(502)
