const path=require("node:path")
const fs=require("node:fs")
const req=require("node:module").createRequire(path.resolve('frontend/package.json'))
fs.mkdirSync('.local/web39',{recursive:true})
req('esbuild').buildSync({
 stdin:{resolveDir:path.resolve('frontend'),loader:'tsx',contents:`
 import {createRoot} from "react-dom/client"
 import {Consult} from "./src/Consult"
 fetch('/session').then(r=>{
  if(r.ok)createRoot(document.getElementById("main")).render(<><h1>Tư vấn thuốc · Bản thử 039</h1><Consult staff={false}/></>)
  else document.getElementById("login").hidden=false
 })
 `},jsx:"automatic",bundle:true,minify:true,outfile:".local/web39/app.js"
})
fs.writeFileSync(".local/web39/index.html",`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VNMED24 · Tư vấn thử nghiệm</title>
<link rel="stylesheet" href="/assets/app.css"><style>*{box-sizing:border-box}body{margin:0;font:16px/1.55 system-ui;color:#17394d}main{margin:auto}button,input{font:inherit}button{border:0;background:#e6f6f4;color:#006459}section{background:white}#login{margin:48px auto;max-width:640px;padding:20px}h1{font-size:20px!important}.reply .luna-follow{flex-wrap:wrap}.reply .luna-follow button{min-height:40px;max-width:100%;white-space:normal}</style>
<body class="review"><main id="main"><div id="login" hidden>Hãy <a href="http://127.0.0.1:13028/consult" target="_blank" rel="noopener">đăng nhập demo</a> bằng tài khoản người mua hoặc dược sĩ, rồi <a href="/consult">mở lại bản thử</a>.</div></main><script src="/assets/app.js"></script></body></html>`)
