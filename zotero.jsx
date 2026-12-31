import React,{useEffect,useRef,useState} from 'react'
const local=location.origin==='http://127.0.0.1:8765'
const valid=k=>typeof k==='string'&&/^[A-Z0-9]{8}$/.test(k)
const isPDF=x=>x?.data?.itemType==='attachment'&&x.data.contentType==='application/pdf'
// Treat Zotero's formatted HTML as inert text. Never insert it into the live DOM.
function plain(html){
 const template=document.createElement('template')
 template.innerHTML=typeof html==='string'?html:''
 template.content.querySelectorAll('script,style').forEach(x=>x.remove())
 return template.content.textContent.replace(/\s+/g,' ').trim()
}
function metadata(item,style){
 const d=item.data
 const people=d.creators||[]
 const authors=people.filter(c=>c.creatorType==='author')
 const author=(authors.length?authors:people).map(c=>c.name||[c.firstName,c.lastName].filter(Boolean).join(' ')).join('; ')
 const year=String(d.date||'').match(/\b\d{4}\b/)?.[0]||''
 const title=d.title||d.filename||item.key
 const doi=String(d.DOI||'')
 const info={title,author,year,doi,type:({journalArticle:'Bài báo',book:'Sách',thesis:'Luận văn',newspaperArticle:'Báo'})[d.itemType]||'Tài liệu',
 publisher:d.publisher||d.publicationTitle||'',isbn:d.ISBN||d.ISSN||'',topic:(d.tags||[]).map(t=>t.tag).filter(Boolean).join(', '),
 lang:({vi:'vie',en:'eng',fr:'fre',de:'ger',zh:'chi'})[d.language?.toLowerCase().split('-')[0]]||'und'}
 const bib=plain(item.bib)
 return {info,extras:{zStyle:bib?style:'Mô tả cơ bản',zBib:bib||[author,year,title,info.publisher,doi].filter(Boolean).join('. '),
 zCitation:plain(item.citation),zTex:typeof item.bibtex==='string'?item.bibtex.trim():'',zVersion:String(item.version??'')}}
}
function client({mode,uid,token,style},signal){
 const desktop=mode==='desktop'
 const origin=desktop?'/zotero/':'https://api.zotero.org/users/'+uid+'/'
 const headers=desktop?{'X-Scihub':'zotero'}:{Authorization:'Bearer '+token}
 let until=0
 async function request(path){
  signal.throwIfAborted()
  if(until>Date.now())await new Promise(r=>setTimeout(r,until-Date.now()))
  const url=origin+path
  let res
  try{
   res=await fetch(url,{signal,headers,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:path.endsWith('/file')?'follow':'error'})
  }catch(e){
   signal.throwIfAborted()
   throw Error(desktop?'Không kết nối được trình khởi chạy Scihub.':'Không thể tải từ Zotero. Kiểm tra mạng hoặc dùng bản Desktop với tệp trên máy.')
  }
  const delay=Number(res.headers.get('Backoff'))
  if(delay>0)until=Date.now()+delay*1000
  if(!res.ok){
   const msg=desktop?'Mở Zotero, bật API cục bộ và kiểm tra tệp PDF có trên máy.':'Kiểm tra User ID, quyền đọc thư viện và quyền truy cập tệp của API key.'
   const e=Error(res.status===429?'Zotero giới hạn lượt tải. Thử lại sau '+(res.headers.get('Retry-After')||60)+' giây.':'Zotero HTTP '+res.status+'. '+msg)
   e.fatal=[401,403,429,503].includes(res.status)
   throw e
  }
  return res
 }
 async function* pages(path,format){
  const seen=new Set()
  for(let start=0;;start+=25){
   const params=new URLSearchParams({start,limit:25,sort:'dateAdded',direction:'asc',include:format?'data,citation,bib,bibtex':'data',style})
   let list
   try{list=await (await request(path+'?'+params)).json()}
   catch(err){
    if(!format||err.fatal||signal.aborted)throw err
    // Older clients may not support all export formats in a single response.
    params.set('include','data,citation,bib')
    try{list=await (await request(path+'?'+params)).json()}
    catch(second){
     if(second.fatal||signal.aborted)throw second
     params.set('include','data')
     list=await (await request(path+'?'+params)).json()
    }
   }
   if(!Array.isArray(list))throw Error('Zotero không trả về danh sách hợp lệ.')
   if(list.length&&list[0].key&&seen.has(list[0].key))throw Error('Zotero trả lại trang đã đọc. Vui lòng chạy lại.')
   if(list[0]?.key)seen.add(list[0].key)
   yield list
   if(list.length<25)return
  }
 }
 async function pdf(key){
  if(!valid(key))throw Error('Mã PDF không hợp lệ.')
  const r=await request('items/'+key+'/file')
  const blob=await r.blob()
  if(!(await blob.slice(0,1024).text()).includes('%PDF-'))throw Error('Tệp tải về không có chữ ký PDF.')
  return blob.slice(0,blob.size,'application/pdf')
 }
 return {pages,pdf}
}
async function synchronize(config,signal,notify){
 const lib=window.library,source=(config.mode==='desktop'?'desktop':config.uid)
 const {pages,pdf}=client(config,signal)
 const report={partial:0,seen:0,created:0,updated:0,downloads:0,kept:0,errors:0,issues:[]}
 const notifyError=(key,e)=>{
  signal.throwIfAborted()
  if(e.fatal)throw e
  report.errors++
  if(report.issues.length<8)report.issues.push(key+' · '+e.message)
 }
 for await(const list of pages('items/top',true)){
  const items=list.filter(x=>!['note','annotation'].includes(x.data?.itemType)&&(x.data?.itemType!=='attachment'||isPDF(x)))
  const batch=[],files=[]
  const commit=async()=>{
   if(!batch.length)return
   const saved=batch.splice(0),attachments=files.splice(0)
   await lib.save(s=>{
    const byID=new Map(s.books.map(b=>[b.id,b]))
    for(const {book,fresh,before} of saved){
     const old=byID.get(book.id)
     if(fresh?old:JSON.stringify(old)!==before)throw Error('Kho đã thay đổi trong khi đồng bộ. Vui lòng chạy lại.')
     if(fresh)s.books.push(book)
     else Object.assign(old,book)
     byID.set(book.id,book)
    }
   },attachments,false,true)
   report.downloads+=attachments.length
   for(const x of saved)report[x.fresh?'created':'updated']++
   notify({...report})
  }
  for(const item of items){
   signal.throwIfAborted()
   if(!valid(item.key)||!item.data){notifyError('?',Error('Mã mục không hợp lệ.'));continue}
   report.seen++;notify({...report})
   const identity=source+':'+item.key
   const existing=lib.current().books.filter(b=>b.zSource===identity)
   const {info,extras}=metadata(item,config.style)
   if(!isPDF(item)&&(!extras.zTex||!extras.zCitation||!item.bib))report.partial++
   const incoming=[]
   if(config.pdf){
    try{
     if(isPDF(item))incoming.push(item)
     else if(item.meta?.numChildren!==0){
      for await(const children of pages('items/'+item.key+'/children',false))incoming.push(...children.filter(x=>isPDF(x)&&valid(x.key)))
     }
    }catch(e){notifyError(item.key,e)}
   }
   // Match stable attachment IDs, even if Zotero changes their order.
   const pairs=existing.map(old=>({old,att:incoming.find(a=>a.key===old.zAttachment)}))
   for(const att of incoming){
    if(pairs.some(x=>x.att===att))continue
    const free=pairs.find(x=>!x.att&&!x.old.zAttachment&&!x.old.file)
    if(free)free.att=att
    else pairs.push({att})
   }
   if(!pairs.length)pairs.push({})
   for(const {old,att} of pairs){
    const b=old?{...old}:{id:lib.idFor('S'),added:lib.today(),source:'Zotero',group:'Zotero',zSource:identity}
    const previous=JSON.parse(old?.zBaseline||'{}')
    let kept=false
    for(const [k,v] of Object.entries(info)){
     if(!old||(b[k]??'')===(previous[k]??''))b[k]=v
     else if(b[k]!==v)kept=true
    }
    const next={...extras}
    if(old?.zTex&&!next.zTex)next.zTex=old.zTex
    if(old?.zBib&&!item.bib)Object.assign(next,{zBib:old.zBib,zCitation:old.zCitation,zStyle:old.zStyle})
    Object.assign(b,next,{zBaseline:JSON.stringify(info)})
    let blob
    if(att){
     b.zAttachment=att.key
     const revision=[att.version,att.data.md5,att.data.mtime,att.data.filename].join(':')
     if(b.zLocalFile)kept=true
     else if(!b.file||revision!==b.zRevision||config.force||config.mode==='desktop'&&!att.data.mtime&&!att.data.md5){
      try{
       blob=await pdf(att.key)
       const name=String(att.data.filename||att.key).split(/[\\/]/).pop()
       b.file=/\.pdf$/i.test(name)?name:name+'.pdf'
       b.zRevision=revision
      }catch(e){notifyError(att.key,e)}
     }
    }
    if(kept)report.kept++
    if(!old||blob||JSON.stringify(old)!==JSON.stringify(b)){
     batch.push({book:b,fresh:!old,before:JSON.stringify(old)})
     if(blob)files.push([b.id,blob])
    }
    if(files.length>=3||files.reduce((n,x)=>n+x[1].size,0)>25000000)await commit()
   }
  }
  await commit()
 }
 return report
}
export default function ZoteroSync(){
 const [mode,setMode]=useState(local?'desktop':'web'),[busy,setBusy]=useState(false),[msg,setMsg]=useState(''),[report,setReport]=useState(null)
 const ref=useRef()
 useEffect(()=>()=>ref.current?.abort(),[])
 const books=window.library.current().books.filter(b=>b.zSource)
 async function start(e){
  e.preventDefault()
  const form=e.currentTarget
  const config=Object.fromEntries(new FormData(form))
  config.mode=mode
  if(mode==='web'){
   if(!/^\d{1,12}$/.test(config.uid)||!config.token.trim())return setMsg('Nhập User ID dạng số và khóa đọc Zotero.')
   config.token=config.token.trim()
   form.elements.token.value=''
  }
  ref.current=new AbortController()
  setBusy(true);setReport(null);setMsg('Đang kết nối Zotero…')
  try{
   const r=await synchronize(config,ref.current.signal,setReport)
   setReport(r);setMsg(r.errors?'Đã lưu phần đọc được. Có lỗi cần kiểm tra.':'Đã đồng bộ xong.')
  }catch(err){setMsg((ref.current.signal.aborted?'Đã dừng.':err.message)+' Các đợt đã lưu được giữ nguyên.')}
  finally{config.token='';setBusy(false)}
 }
 function bib(){
  const text=[...new Map(books.filter(b=>b.zTex).map(b=>[b.zSource,b.zTex])).values()].join('\n\n')
  window.library.download(new Blob([text],{type:'text/plain'}),'Zotero-Scihub.bib')
 }
 return <section><div className="row"><h2>Đồng bộ Zotero</h2><span className="pill">{books.length} bản trên trình duyệt này</span></div>
 <p>Nhận tài liệu, trích dẫn và PDF từ thư viện cá nhân. Chỉ đọc từ Zotero. Đồng bộ lại để nhận thay đổi.</p>
 <form onSubmit={start}><fieldset disabled={busy} className="tw-border-0 tw-p-0 tw-m-0 tw-min-w-0">
 <div className="grid">
 <label>Nguồn dữ liệu<select value={mode} onChange={e=>{setMode(e.target.value);setReport(null);setMsg('')}}><option value="web">Zotero Web API</option><option value="desktop">Zotero Desktop trên PC</option></select></label>
 <label>Kiểu trích dẫn<select name="style"><option value="apa">APA</option><option value="ieee">IEEE</option><option value="vancouver">Vancouver</option><option value="chicago-author-date">Chicago Author-Date</option></select></label>
 {mode==='web'?<><label>User ID Zotero<input name="uid" type="text" inputMode="numeric" pattern="[0-9]+" placeholder="Mã số tài khoản" required/></label>
 <label>API key chỉ đọc<input name="token" type="password" autoComplete="off" required placeholder="Chỉ dùng cho lần đồng bộ này"/></label>
 <div className="wide"><a href="https://www.zotero.org/settings/keys" rel="noreferrer" target="_blank">Xem User ID và tạo khóa riêng ↗</a> · Chỉ cấp quyền đọc thư viện cá nhân và tệp. Không dùng mật khẩu Zotero.</div></>:
 <div className="wide">{local?'Mở Zotero, bật “Allow other applications on this computer to communicate with Zotero” trong cài đặt nâng cao.':'Chế độ này cần mở Scihub bằng Mo-Scihub.cmd trên PC có Zotero. Kho trên PC và GitHub Pages tách riêng.'}</div>}
 <label className="line"><input className="tw-w-auto" type="checkbox" name="pdf" defaultChecked/>Tải cả PDF về máy</label>
 <label className="line"><input className="tw-w-auto" type="checkbox" name="force"/>Tải lại cả PDF chưa đổi</label>
 </div><p>Mỗi PDF là một bản. Không xóa bản cục bộ khi nguồn bị xóa. Giữ một nguồn cố định để tránh trùng giữa Web và Desktop.</p>
 <button disabled={mode==='desktop'&&!local} className="primary">Đồng bộ từ Zotero</button>
 </fieldset></form>
 {busy&&<button onClick={()=>ref.current?.abort()}>Dừng đồng bộ</button>}
 <div role="status" className="tw-my-3">{msg} {report&&<><div>Đã đọc {report.seen} mục · Thêm {report.created} bản · Cập nhật {report.updated} · Tải {report.downloads} PDF · Giữ sửa đổi {report.kept} · Lỗi {report.errors}</div>{report.partial>0&&<small>{report.partial} mục thiếu một phần trích dẫn hoặc BibTeX. Kiểm tra lại kiểu trích dẫn và đồng bộ lại.</small>}
 {report.issues.map((x,i)=><small key={i}>{x}</small>)}</>}</div>
 {!!books.length&&<div className="line"><button onClick={()=>window.library.go(1,'Zotero')}>Mở kho Zotero</button><button disabled={!books.some(b=>b.zTex)} onClick={bib}>Xuất BibTeX</button><small>Chọn tên tài liệu trong kho để sao chép trích dẫn.</small></div>}</section>
}
