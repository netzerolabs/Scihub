import {build} from 'esbuild'
import fs from 'node:fs'
import postcss from 'postcss'
import tailwind from 'tailwindcss'
const opts={bundle:true,minify:true,legalComments:'eof',target:'es2022'}
await build({...opts,entryPoints:['ui.jsx'],external:['./pdf.mjs','./epub.mjs'],outfile:'ui.js',format:'iife'})
await build({...opts,stdin:{contents:"export {default} from 'epubjs'",resolveDir:process.cwd()},format:'esm',outfile:'epub.mjs'})
for(const part of ['pdf','pdf.worker'])fs.copyFileSync('node_modules/pdfjs-dist/build/'+part+'.min.mjs',part+'.mjs')
const css=await postcss([tailwind({content:['./ui.jsx','./connections.jsx','./zotero.jsx'],prefix:'tw-',corePlugins:{preflight:false}})]).process('@tailwind utilities;',{from:undefined})
fs.writeFileSync('ui.css',css.css)
