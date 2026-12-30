(function(){
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const base=path.join(__dirname,'dist');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.woff2':'font/woff2','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webm':'video/webm','.mp4':'video/mp4'};
http.createServer((req,res)=>{
  try{
    const route=new URL(req.url,'http://127.0.0.1').pathname;
    if(route==='/'||route==='/soutest/'||route==='/index.html')return res.writeHead(302,{Location:'/soutest'}).end();
    const name=route==='/soutest'?'index.html':route.slice(1);
    const type=types[path.extname(name)];
    if(!['GET','HEAD'].includes(req.method)||!type||!/^((fonts|media)\/)?[\w-]+\.[\w]+$/.test(name))throw Error();
    const f=path.join(base,name);
    const {size}=fs.statSync(f);
    let start=0,end=size-1;
    const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
    const headers={'Accept-Ranges':'bytes','Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'};
    if(m){
      if(!m[1])start=Math.max(0,size-Number(m[2]));
      else {start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]))}
      if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
      headers['Content-Range']=`bytes ${start}-${end}/${size}`;
    }
    res.writeHead(m?206:200,{...headers,'Content-Length':end-start+1});
    if(req.method==='HEAD')return res.end();
    const stream=fs.createReadStream(f,{start,end});res.on('close',()=>stream.destroy());
    stream.on('error',()=>res.destroy()).pipe(res);
  }catch{res.writeHead(404).end('Not found')}
}).listen(Number(process.argv[2]||4175),'127.0.0.1',function(){console.log(`http://127.0.0.1:${this.address().port}/soutest`)});
})();
