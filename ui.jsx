import React,{useEffect,useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import Connections,{askAI} from './connections.jsx'
const api=()=>window.library
let root
window.sciUI={
 detach(){root?.unmount();root=null},
 mount(el,page,term){
  root=createRoot(el)
  root.render(page===6?<Chart/>:page===9?<Connections/>:<Shelf term={term}/>)
 }
}
function Chart(){
 const books=api().current().books
 const rows=['PDF','EPUB','Tệp khác','Chưa gắn tệp'].map((name,i)=>[name,books.filter(b=>(!b.file?3:/\.pdf$/i.test(b.file)?0:/\.epub$/i.test(b.file)?1:2)===i).length])
 return <section><h2>Định dạng của toàn kho</h2><p>Tổng cộng {books.length} bản</p>
 {rows.map(([name,n])=><div key={name} className="tw-flex tw-items-center tw-gap-3 tw-my-3">
 <b className="tw-w-28">{name}</b><div className="tw-flex-1 tw-rounded-full tw-bg-slate-100"><div className="tw-rounded-full tw-bg-violet-600 tw-h-3" style={{width:(100*n/(books.length||1))+'%'}}/></div><span>{n}</span></div>)}</section>
}
function Shelf({term}){
 const {get,current,go,fold,readable,add}=api()
 const books=current().books.filter(readable)
 const book=books.find(b=>'@'+b.id===term)
 const [marks,setMarks]=useState({}),[query,setQuery]=useState('')
 useEffect(()=>{let live=true
 Promise.all(books.map(async b=>[b.id,await get('reading:'+b.id)])).then(a=>{if(live)setMarks(Object.fromEntries(a))})
 return ()=>{live=false}
 },[])
 if(book)return <Reader book={book}/>
 const list=books.filter(b=>fold([b.title,b.author,b.group,b.id].join(' ')).includes(fold(query))).sort((a,b)=>(marks[b.id]?.time||0)-(marks[a.id]?.time||0))
 return <><div className="row"><h1>Phòng đọc</h1><button className="primary" onClick={add}>＋ Thêm ấn phẩm</button></div>
 <p>{books.length} bản PDF và EPUB · Vị trí đọc được lưu riêng trên trình duyệt.</p>
 <input placeholder="Tìm trong phòng đọc…" value={query} onChange={e=>setQuery(e.target.value)}/>
 {!list.length?<section><h2>{books.length?'Không tìm thấy sách':'Đưa cuốn sách đầu tiên vào phòng đọc'}</h2><p>Chọn “Thêm ấn phẩm”, đính kèm tệp PDF hoặc EPUB rồi lưu lại.</p></section>:null}
 <div className="tw-grid sm:tw-grid-cols-2 xl:tw-grid-cols-3 tw-gap-4 tw-mt-5">{list.map(b=>{
 const m=marks[b.id],pdf=/pdf$/i.test(b.file)
 return <section key={b.id} className="tw-m-0 tw-flex tw-flex-col tw-gap-3">
 <div className="tw-flex tw-gap-4"><div className={'tw-rounded-r-lg tw-shadow-md tw-text-white tw-p-4 tw-h-24 tw-flex tw-items-end tw-font-bold '+(pdf?'tw-bg-indigo-600':'tw-bg-teal-700')}>{pdf?'PDF':'EPUB'}</div>
 <div className="tw-min-w-0 tw-break-words"><small>{b.group||b.type}</small><h2>{b.title}</h2>{b.author}</div></div>
 <div className="tw-mt-auto"><small>{m?(pdf?'Trang ':'Chương ')+m.position+' / '+m.total:'Chưa đọc'}</small>
 <div className="tw-bg-slate-100 tw-rounded-full tw-my-2"><div className="tw-bg-teal-500 tw-h-1.5 tw-rounded-full" style={{width:(m?100*m.position/m.total:0)+'%'}}/></div></div>
 <div className="line"><button className="primary" onClick={()=>go(8,'@'+b.id)}>{m?'Đọc tiếp':'Mở sách'}</button><button onClick={()=>api().info(b.id)}>Chi tiết</button></div>
 </section>})}</div></>
}
async function openDocument(book){
 const file=await api().get(book.id)
 if(!file)throw Error('Không tìm thấy tệp đính kèm.')
 const data=await file.arrayBuffer()
 if(/\.pdf$/i.test(book.file)){
  const pdf=await import('./pdf.mjs')
  pdf.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.mjs',document.baseURI).href
  const doc=await pdf.getDocument({data,isEvalSupported:false,useSystemFonts:true}).promise
  return {kind:'Trang',total:doc.numPages,close:()=>doc.destroy(),page:n=>doc.getPage(n),async text(n){
   const page=await doc.getPage(n)
   return (await page.getTextContent()).items.map(x=>x.str).join(' ')
  }}
 }
 const {default:epub}=await import('./epub.mjs')
 const doc=epub()
 doc.spine.hooks.content.clear() // Text mode needs no injected base tag or canonical link.
 await doc.open(data,'binary')
 if(!doc.spine.length)throw Error('EPUB không có chương đọc được.')
 return {kind:'Chương',total:doc.spine.length,close:()=>doc.destroy(),async text(n){
  const chapter=doc.spine.get(n-1)
  const xml=await chapter.load(doc.load.bind(doc))
  const el=(xml.querySelector('body')||xml).cloneNode(true)
  el.querySelectorAll('script,style,iframe,object,svg').forEach(x=>x.remove())
  el.querySelectorAll('p,h1,h2,h3,br,li,div').forEach(x=>x.append('\n'))
  const text=el.textContent.trim()
  chapter.unload()
  return text
 }}
}
function Reader({book}){
 const [doc,setDoc]=useState(),[n,setN]=useState(1),[zoom,setZoom]=useState(100),[text,setText]=useState(''),[err,setErr]=useState('')
 const canvas=useRef(),pane=useRef()
 useEffect(()=>{
 let alive=true,opened
 ;(async()=>{
 const m=await api().get('reading:'+book.id)
 opened=await openDocument(book)
 if(!alive)return opened.close()
 setN(Math.min(opened.total,m?.position||1));setDoc(opened)
 })().catch(e=>setErr(e.message))
 return ()=>{alive=false;opened?.close()}
 },[])
 useEffect(()=>{
 if(!doc)return
 let alive=true,task
 pane.current.scrollTop=0;setErr('');setText('')
 ;(async()=>{
 if(doc.page){
  const page=await doc.page(n)
  if(!alive)return
  const c=canvas.current
  const scale=Math.min(3,(pane.current.clientWidth-34)*zoom/100/page.getViewport({scale:1}).width)
  const viewport=page.getViewport({scale:Math.max(.1,scale)})
  const ratio=Math.min(2,window.devicePixelRatio,Math.sqrt(9000000/(viewport.width*viewport.height)))
  c.width=viewport.width*ratio;c.height=viewport.height*ratio;c.style.width=viewport.width+'px'
  task=page.render({canvasContext:c.getContext('2d'),viewport,transform:[ratio,0,0,ratio,0,0]})
  await task.promise
 }else{
  const content=await doc.text(n)
  if(alive)setText(content||'Chương này không có văn bản.')
 }
 if(alive)await api().position(book.id,{position:n,total:doc.total,time:Date.now()})
 })().catch(e=>{if(alive)setErr(e.message)})
 return ()=>{alive=false;task?.cancel()}
 },[doc,n,zoom])
 return <><div className="row"><button onClick={()=>api().go(8)}>← Phòng đọc</button><h2>{book.title}</h2><button onClick={()=>api().downloadFile(book)}>Tải bản gốc</button></div>
 {err&&<p role="alert">Không mở được nội dung. {err}</p>}
 {!doc&&!err&&<p>Đang mở tệp trên máy…</p>}
 {doc&&<><div className="line tw-my-4"><button disabled={n<=1} onClick={()=>setN(n-1)}>← Trước</button>{doc.kind}
 <input key={n} aria-label="Đến trang hoặc chương" type="number" className="tw-w-20" defaultValue={n} min="1" max={doc.total} onKeyDown={e=>{if(e.key==='Enter')e.target.blur()}} onBlur={e=>{const v=Math.max(1,Math.min(doc.total,Math.floor(+e.target.value)));setN(v);e.target.value=v}}/> / {doc.total}
 <button disabled={n>=doc.total} onClick={()=>setN(n+1)}>Sau →</button>
 <button disabled={zoom<=50} onClick={()=>setZoom(zoom-25)}>−</button>{zoom}%<button disabled={zoom>=200} onClick={()=>setZoom(zoom+25)}>＋</button></div>
 <div className="tw-grid xl:tw-grid-cols-[minmax(0,1fr)_300px] tw-gap-4"><div ref={pane} className="tw-overflow-auto tw-rounded-xl tw-p-4 tw-bg-slate-200 tw-h-[72vh]">
 {doc.page?<canvas ref={canvas} className="tw-block tw-mx-auto tw-shadow-lg"/>:<article className="tw-whitespace-pre-line tw-bg-amber-50 tw-p-6 tw-rounded-lg tw-leading-loose tw-font-serif" style={{fontSize:19*zoom/100}}>{text}</article>}</div>
 <SearchDoc doc={doc} jump={setN}/></div></>}</>
}
function SearchDoc({doc,jump}){
 const [q,setQ]=useState(''),[hits,setHits]=useState([]),[status,setStatus]=useState(''),[answer,setAnswer]=useState(''),[busy,setBusy]=useState(false)
 const cancel=useRef(false)
 useEffect(()=>()=>{cancel.current=true},[])
 async function search(){
  const terms=[...new Set(api().fold(q).match(/[\p{L}\d]+/gu))]
  if(!terms.length)return
  setBusy(true);setHits([]);setAnswer('');cancel.current=false
  let best=[]
  try{
   for(let i=1;i<=doc.total&&!cancel.current;i++){
    setStatus('Đang tìm '+i+' / '+doc.total)
    const raw=await doc.text(i)
    for(let k=0;k<raw.length;k+=700){
     const text=raw.slice(k,k+850),s=api().fold(text)
     const score=terms.filter(t=>s.includes(t)).length+(s.includes(api().fold(q))?3:0)
     if(score)best=[...best,{text,score,i}].sort((a,b)=>b.score-a.score).slice(0,5)
    }
   }
   setHits(best);setStatus(cancel.current?'Đã dừng':best.length?'Đoạn liên quan':'Không có kết quả. PDF ảnh cần OCR.')
  }catch(e){setStatus(e.message)}finally{setBusy(false)}
 }
 async function ask(){
  if(!confirm('Gửi câu hỏi và các đoạn hiển thị qua Supabase đến OpenAI? Có thể phát sinh phí API.'))return
  setBusy(true)
  try{setAnswer(await askAI(q,hits))}catch(e){setAnswer(e.message)}finally{setBusy(false)}
 }
 return <section className="tw-m-0 tw-max-h-[72vh]"><h2>Tra trong sách</h2><p>Tìm nội dung trên máy trước khi hỏi AI.</p>
 <textarea rows="3" maxLength={500} value={q} disabled={busy} onChange={e=>{setQ(e.target.value);setHits([]);setAnswer('')}} placeholder="Từ khóa hoặc câu hỏi…"/>
 <div className="line tw-my-3"><button className="primary" disabled={busy||!q.trim()} onClick={search}>Tìm trong sách</button>{busy&&!hits.length&&<button onClick={()=>cancel.current=true}>Dừng</button>}
 {hits.length>0&&<button disabled={busy} onClick={ask}>Hỏi ChatGPT</button>}</div>
 <small role="status">{status}</small><div className="tw-whitespace-pre-wrap">{answer}</div>
 {hits.map(({i,text},k)=><div key={k}><button className="link" onClick={()=>jump(i)}>[{k+1}] {doc.kind} {i}</button><details><summary>{text.slice(0,100)}…</summary>{text}</details></div>)}</section>
}
