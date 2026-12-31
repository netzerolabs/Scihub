import ZoteroSync from './zotero.jsx'
import React,{useState} from 'react'
const api=()=>window.library
const keys=['id','title','author','type','year','isbn','topic','group','shelf','publisher','lang']
const headers=["Mã bản","Tên ấn phẩm","Tác giả","Loại","Năm","ISBN / ISSN","Chủ đề","Bộ sưu tập","Kệ","Nhà xuất bản","Ngôn ngữ"]
const rows=()=>api().current().books.map(b=>keys.map(k=>String(b[k]||'')))
const clean=s=>s.replace(/[\t\r\n]+/g,' ').replace(/^(\s*[=+@-])/,"'$1")
function tsv(){
 return [headers,...rows()].map(row=>row.map(clean).join('\t')).join('\r\n')
}
function merge(input){
 if(!input.length)throw Error('Không có ấn phẩm.')
 const seen=new Set(),changes=[]
 let updated=0
 for(const row of input){
  if(!Array.isArray(row)||row.length>keys.length||!row.every(s=>typeof s==='string'))throw Error('Sai cấu trúc cột.')
  const data=Object.fromEntries(keys.map((k,i)=>[k,(row[i]||'').trim().replace(/^'(?=[=+@-])/,'')]))
  if(!data.title||/[\x00-\x1f]/.test(row.join('')))throw Error('Thiếu tiêu đề hoặc chứa ký tự điều khiển.')
  data.id=data.id||api().idFor('S')
  if(!/^S[0-9A-F]{8}$/.test(data.id)||seen.has(data.id))throw Error('Mã sai hoặc trùng '+data.id)
  seen.add(data.id)
  data.type=data.type||'Sách';data.lang=data.lang||'vie'
  const existing=api().current().books.find(b=>b.id===data.id)
  if(existing&&keys.every(k=>(existing[k]||'')===data[k]))continue
  if(existing?.original)throw Error('Không ghi đè MARC gốc. Kiểm tra '+data.id)
  if(existing)updated++
  changes.push(data)
 }
 if(!changes.length)return 'Danh mục đã giống nhau.'
 if(!confirm('Thêm '+(changes.length-updated)+' bản và cập nhật '+updated+' bản trùng mã, gồm cả ô trống. Tiếp tục?'))return 'Đã hủy.'
 return api().save(s=>{
  for(const b of changes){
   const old=s.books.find(x=>x.id===b.id)
   if(old)Object.assign(old,b)
   else s.books.push({...b,added:api().today()})
  }
 })
}
function fromSheet(text){
 const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(s=>s.trim()).map(s=>s.split('\t'))
 if(lines.shift()?.join('|')!==headers.join('|'))throw Error('Cần cả hàng tiêu đề A1:K1 của mẫu Kho.')
 return merge(lines)
}
async function zotero(file){
 const items=JSON.parse(await file.text())
 if(!Array.isArray(items))throw Error('Chọn tệp CSL JSON dạng danh sách.')
 return merge(items.map(x=>['',x.title,(x.author||[]).map(a=>a.literal||[a.family,a.given].filter(Boolean).join(' ')).join('; '),x.type==='article-journal'?'Bài báo':x.type==='thesis'?'Luận văn':'Sách',String(x.issued?.['date-parts']?.[0]?.[0]||''),String(x.ISBN||x.ISSN||''),String(x.keyword||''),'Zotero','',x.publisher||'',({vi:'vie',en:'eng',fr:'fre'})[x.language?.split('-')[0]]||'und']))
}
function exportZ(){
 const items=api().current().books.map(b=>({id:b.id,type:b.type==='Bài báo'?'article-journal':b.type==='Luận văn'?'thesis':'book',title:b.title,author:(b.author||'').split(';').filter(Boolean).map(name=>({literal:name.trim()})),publisher:b.publisher,ISBN:b.isbn,language:b.lang,issued:/^\d{4}$/.test(b.year)?{'date-parts':[[+b.year]]}:undefined}))
 api().download(new Blob([JSON.stringify(items,null,2)],{type:'application/json'}),'Scihub-CSL.json')
}
async function drive(){
 if(!window.showDirectoryPicker)throw Error('Dùng Chrome hoặc Edge, hoặc tải JSON ở mục Quản lý dữ liệu.')
 const dir=await window.showDirectoryPicker({mode:'readwrite'})
 const blob=await api().backupBlob()
 const name='Scihub-'+new Date().toISOString().replaceAll(':','-')+'.json'
 const file=await dir.getFileHandle(name,{create:true})
 const output=await file.createWritable()
 await output.write(blob);await output.close()
 return 'Đã ghi '+name+' vào '+dir.name+'. Kiểm tra trạng thái đồng bộ trong Google Drive.'
}
let session
async function call(path,method='GET',payload){
 if(!session)throw Error('Đăng nhập Supabase trong mục Kết nối trước.')
 const {url,key,token}=session
 const res=await fetch(url+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(method==='POST'&&path.startsWith('/rest')?{Prefer:'resolution=merge-duplicates'}:{})},body:payload?JSON.stringify(payload):undefined})
 if(!res.ok)throw Error('Supabase trả về '+res.status+'. Kiểm tra phiên đăng nhập, quyền và cấu hình.')
 const body=await res.text()
 return body?JSON.parse(body):null
}
export async function askAI(question,hits){
 if(!session?.token)throw Error('Đăng nhập Supabase trong mục Kết nối trước.')
 return (await call('/functions/v1/ask','POST',{question,passages:hits.map(h=>h.text)})).answer
}
export default function Connections(){
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false),[text,setText]=useState(''),[email,setEmail]=useState(session?.email)
 async function run(fn){
  setBusy(true);setStatus('Đang xử lý…')
  try{setStatus(await fn()||'Đã hoàn tất.')}catch(e){setStatus(e.name==='AbortError'?'Đã hủy.':e.message)}finally{setBusy(false)}
 }
 async function login(form){
  const {ref,key,email,password}=Object.fromEntries(new FormData(form))
  if(!/^[a-z0-9]{12,32}$/.test(ref)||!key.startsWith('sb_publishable_'))throw Error('Dùng Project Ref và publishable key của Supabase.')
  session={url:'https://'+ref+'.supabase.co',key}
  try{
   const result=await call('/auth/v1/token?grant_type=password','POST',{email,password})
   session={...session,token:result.access_token,id:result.user.id,email};setEmail(email)
  }catch(e){session=undefined;throw e}finally{form.reset()}
 }
 return <><h1>Kết nối & lưu trữ</h1><p>Dữ liệu gốc nằm trên máy. Từng lần xuất và nhập do bạn thực hiện.</p>
 {status&&<div role="status" className="tw-sticky tw-top-1 tw-bg-indigo-100 tw-rounded-xl tw-p-4 tw-text-indigo-950">{status}</div>}
 <ZoteroSync/>
 <fieldset className="tw-border-0 tw-p-0 tw-m-0 tw-min-w-0" disabled={busy}>
 <section><h2>Google Drive · Sao lưu toàn bộ</h2><p>Chọn thư mục của Google Drive cho máy tính. Tệp JSON không mã hóa chứa cả tài liệu và thông tin độc giả. Chỉ chọn thư mục riêng tư.</p>
 <div className="line"><button className="primary" onClick={()=>run(drive)}>Chọn thư mục và sao lưu</button><button onClick={()=>api().go(7)}>Khôi phục JSON</button></div></section>
 <section><h2>Google Sheets · Quản trị danh mục</h2><p>Sao chép bảng rồi dán tại A1 trên trang Kho. Khi nhập lại, chọn toàn bộ vùng A1:K đến hàng cuối và dán bên dưới. Giữ nguyên mã bản, để trống mã cho bản mới. Các hàng bị bỏ qua không bị xóa.</p>
 <div className="line"><button onClick={()=>run(async()=>{await navigator.clipboard.writeText(tsv());return 'Đã sao chép '+rows().length+' bản.'})}>Sao chép bảng</button><button onClick={()=>api().download(new Blob(['\uFEFF'+tsv()]),'Kho.tsv')}>Tải TSV</button><a href="https://sheets.google.com" target="_blank" rel="noreferrer">Mở Google Sheets ↗</a></div>
 <textarea className="tw-my-3" rows={3} value={text} onChange={e=>setText(e.target.value)} placeholder="Dán cả hàng tiêu đề và dữ liệu tại đây…"/>
 <button disabled={!text} onClick={()=>run(()=>fromSheet(text))}>Đối chiếu và nhập</button></section>
 <section><h2>Zotero · CSL JSON</h2><p>Mỗi tài liệu nhập tạo một mã bản mới. Chỉ trao đổi thông tin thư mục.</p>
 <div className="grid"><input type="file" aria-label="Nhập CSL JSON" accept=".json" onChange={e=>{const f=e.target.files[0];if(f)run(()=>zotero(f));e.target.value=''}}/><button onClick={exportZ}>Xuất CSL JSON</button></div></section>
 <section><h2>Supabase · PostgreSQL và ChatGPT</h2><p>Lưu một bản danh mục 11 cột theo tài khoản. Tệp, độc giả và lịch sử lưu thông vẫn ở trên máy. Phiên đăng nhập chỉ giữ trong bộ nhớ của tab.</p>
 {email?<><p>{email}</p><div className="line"><button onClick={()=>run(async()=>{
 if(!confirm('Ghi thay danh mục trên Supabase bằng '+rows().length+' bản hiện tại?'))return 'Đã hủy.'
 await call('/rest/v1/sci_catalog','POST',{owner:session.id,catalog:rows()})
 })}>Lưu danh mục</button><button onClick={()=>run(async()=>merge((await call('/rest/v1/sci_catalog?select=catalog'))[0]?.catalog||[]))}>Nhập danh mục</button><button onClick={()=>{session=undefined;setEmail('');setStatus('Đã đóng phiên trên tab.')}}>Đăng xuất</button></div></>:
 <form className="grid" onSubmit={e=>{e.preventDefault();const f=e.currentTarget;run(()=>login(f))}}>
 <label>Project Ref<input name="ref" required/></label><label>Publishable key<input name="key" placeholder="sb_publishable_…" required/></label>
 <label>Email Supabase<input name="email" type="email" required/></label><label>Mật khẩu<input name="password" type="password" required autoComplete="current-password"/></label>
 <button className="primary">Đăng nhập Supabase</button></form>}</section></fieldset></>
}
