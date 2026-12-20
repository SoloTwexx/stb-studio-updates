(()=>{const {T,inflateSync,deflateSync}=window.libs
function need(ok,s='Structure RSC7 incompatible'){if(!ok)throw Error(s)}
function size(f){return 512*2**(f&15)*([27,26,25,24,17,11,7,5,4].reduce((n,k,i)=>n+((f>>>k)&[1,1,1,1,127,63,15,3,1][i])*2**i,0))}
function readRage(buffer,name){
 const ext=name.split('.').pop().toLowerCase(),head=new DataView(buffer),h=i=>head.getUint32(i,true)
 need(h(0)===0x37435352&&h(4)===({yft:162,ydr:165,ytd:13})[ext],'RSC7 PC Legacy standard requis • format ou version incompatible')
 const sys=size(h(8)),len=sys+size(h(12));need(len>0&&len<=512*1024**2)
 const bytes=inflateSync(new Uint8Array(buffer,16),{out:new Uint8Array(len)});need(bytes.length===len)
 const d=new DataView(bytes.buffer,bytes.byteOffset,len),u=i=>d.getUint32(i,true),w=i=>d.getUint16(i,true),f=i=>d.getFloat32(i,true)
 function ptr(i){let a=u(i);if(!a)return null
 let x=(a>>>28)===5?a-0x50000000:(a>>>28)===6?sys+a-0x60000000:-1;need(x>=0&&x<len&&u(i+4)===0);return x}
 function list(i){let n=w(i+8),p=ptr(i);need(n<=8192&&(!n||p));return Array.from({length:n},(_,k)=>ptr(p+k*8)).filter(Boolean)}
 const obj=new T.Group(),records=[],textures=[]
 let drawable=ext==='yft'?ptr(48):0,dict=0
 if(ext!=='ytd'){
 need(drawable!==null)
 let shader=ptr(drawable+16);dict=shader?ptr(shader+8):null
 let seen=new Set()
 function hash(str){let n=0;for(let ch of str){n=(n+ch.charCodeAt(0))|0;n=(n+(n<<10))|0;n^=n>>>6}n+=n<<3;n^=n>>>11;return (n+(n<<15))>>>0}
 function diffuse(id){
 if(!shader||id>=w(shader+24))return []
 const fx=ptr(ptr(shader+16)+id*8);if(!fx)return []
 const params=ptr(fx),count=bytes[fx+16],result=[]
 if(!params)return []
 let names=params+count*16
 for(let j=0;j<count;j++)names+=16*bytes[params+j*16]
 for(let j=0;j<count;j++){
 let q=params+j*16;if(bytes[q])continue
 const tex=ptr(q+8);if(!tex)continue
 let s=ptr(tex+40);if(!s)continue
 const title=new TextDecoder().decode(bytes.subarray(s,s+256)).split('\0')[0]
 let key=u(names+4*j)
 result.push({key,title,base:key===hash('diffusesampler')||key===hash('texturesampler')})
 }return result
 }
 for(let lod=0;lod<4;lod++){
 let l=ptr(drawable+80+8*lod);if(!l)continue
 for(let model of list(l))for(let [slot,geo] of list(model+8).entries()){
 if(seen.has(geo))continue;seen.add(geo)
 let vb=ptr(geo+24),ib=ptr(geo+56);if(!vb||!ib)continue
 let info=ptr(vb+48),stride=w(vb+8),n=u(vb+24),count=u(geo+88),idx=ptr(ib+16),data=ptr(vb+16)||ptr(geo+120)
 need(info&&data&&idx&&stride>=12&&n<=65536&&count<=u(ib+8)&&idx+count*2<=len&&data+stride*n<=len)
 let flags=u(info),type=j=>(bytes[info+8+(j>>1)]>>((j%2)*4))&15
 need((flags&1)&&type(0)===6,'Position de sommet non prise en charge')
 let offset=0;for(let j=0;j<6;j++)if(flags&(1<<j))offset+=[0,4,4,8,4,8,12,16,4,4,4][type(j)]
 let pos=new Float32Array(n*3),uv=new Float32Array(n*2),hasUV=(flags&64)&&[1,5].includes(type(6))&&offset+(type(6)===1?4:8)<=stride
 for(let j=0;j<n;j++){let p=data+j*stride;pos.set([f(p),f(p+8),-f(p+4)],3*j)
 if(hasUV){let a=p+offset,t=k=>type(6)===1?T.DataUtils.fromHalfFloat(w(a+k*2)):f(a+k*4);uv.set([t(0),1-t(1)],j*2)}}
 let geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(pos,3));if(hasUV)geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
 let indices=new Uint16Array(count);for(let j=0;j<count;j++){indices[j]=w(idx+j*2);need(indices[j]<n)}
 geometry.setIndex(new T.BufferAttribute(indices,1));geometry.computeVertexNormals()
 let m=new T.Mesh(geometry,new T.MeshStandardMaterial({side:T.DoubleSide}));m.name='LOD '+lod+' • '+(records.length+1);m.visible=lod===0;obj.add(m)
 let mapping=ptr(model+32),id=mapping?w(mapping+2*slot):0,refs=diffuse(id)
 let label=refs.find(t=>t.key===181641832||/(?:_sign_|livery)/i.test(t.title))?.title||refs.find(t=>t.base)?.title||''
 m.name='LOD '+lod+' • '+(records.length+1)+' · '+(label||'Matériau '+id)
 records.push({lod,m,n,id,label,refs,data,stride,extra:[ptr(vb+32),ptr(geo+120)].filter(a=>a&&a!==data)})
 }}
 need(records.length,'Aucun maillage compatible')
 if(!records.some(x=>x.m.visible))records[0].m.visible=true
 }
 if(dict!==null)for(let t of list(dict+48)){
 let width=w(t+80),height=w(t+82),format=u(t+88),levels=bytes[t+93],data=ptr(t+112),s=ptr(t+40)
 let kind=({21:0,22:4,827611204:1,861165636:3,894720068:5})[format]
 if(kind===undefined||!width||!height||width>8192||height>8192||!data||w(t+84)>1||!levels||levels>15)continue
 let title=s?new TextDecoder().decode(bytes.subarray(s,s+256)).split('\0')[0]:'Texture'
 let maps=[],start=data
 for(let j=0;j<levels;j++){let x=Math.max(1,width>>j),y=Math.max(1,height>>j),length=kind%2?Math.ceil(x/4)*Math.ceil(y/4)*(kind===1?8:16):x*y*4
 maps.push({start,length,x,y});start+=length}
 let cap=0;for(let j=0,b=w(t+86)*height;j<levels;j++,b=Math.floor(b/4))cap+=b;if(start>len||start-data>cap)continue
 textures.push({title,kind,maps,small(){
 if(this.edit)return this.edit
 if(!this.thumb){let {start,x,y}=maps.find(m=>Math.max(m.x,m.y)<=512)||maps[0]
 if(x*y>4194304)return null
 let a=document.createElement('canvas');a.width=x;a.height=y;let ctx=a.getContext('2d'),im=ctx.createImageData(x,y)
 codec(bytes.subarray(start),im,kind,false);ctx.putImageData(im,0,0);this.thumb=a}
 return this.thumb},get(){
 if(!this.canvas){let a=document.createElement('canvas');a.width=width;a.height=height
 let im=a.getContext('2d').createImageData(width,height);codec(bytes.subarray(data),im,kind,false);a.getContext('2d').putImageData(im,0,0);this.canvas=a}return this.canvas}})
 }
 if(ext==='ytd'){need(textures.length,'Aucune texture compatible');let m=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({side:T.DoubleSide}));obj.add(m)}
 return {obj,textures,records,name,save(){
 const moved=records.some(r=>r.m.position.lengthSq()>0);if(!moved&&!textures.some(t=>t.edit)&&(ext==='ytd'||(obj.updateMatrix(),obj.matrix.equals(new T.Matrix4()))))return new Blob([buffer])
 let out=bytes.slice(),v=new DataView(out.buffer)
 obj.updateMatrix()
 if(ext!=='ytd'&&(moved||!obj.matrix.equals(new T.Matrix4()))){
 need(obj.scale.x===obj.scale.y&&obj.scale.y===obj.scale.z&&obj.scale.x>0&&!obj.rotation.x&&!obj.rotation.y&&!obj.rotation.z,'Export GTA limité au déplacement et à l’échelle uniforme positive')
 const ranges=[];for(let {m,n,data,stride,extra} of records)for(let a of new Set([data,...extra])){
 const delta=m.position.clone().multiplyScalar(obj.scale.x).add(obj.position)
 need(!ranges.some(r=>a<r.end&&a+n*stride>r.start&&(!r.delta.equals(delta)||stride!==r.stride)),'Maillages liés • déplacement incompatible')
 ranges.push({start:a,end:a+n*stride,delta,stride})
 need(a+stride*n<=len);if(a!==data)need(bytes.subarray(a,a+stride*n).every((b,i)=>b===bytes[data+i]),'Tampon secondaire différent')
 for(let i=0;i<n;i++)for(let k=0;k<3;k++){let p=a+i*stride+4*k;v.setFloat32(p,f(p)*obj.scale.x+[delta.x,-delta.z,delta.y][k],true)}
 }}
 for(let t of textures)if(t.edit){
 for(let {start,length,x,y} of t.maps){let a=document.createElement('canvas');a.width=x;a.height=y;let ctx=a.getContext('2d');ctx.drawImage(t.edit,0,0,x,y);codec(out.subarray(start,start+length),ctx.getImageData(0,0,x,y),t.kind,true)}
 }
 return new Blob([buffer.slice(0,16),deflateSync(out)])}}
}
function codec(buf,{width:w,height:h,data:p},kind,encode){
 if(!(kind%2)){for(let i=0;i<w*h*4;i+=4)for(let k=0;k<4;k++){
 let j=i+[2,1,0,3][k];if(encode)buf[j]=p[i+k];else p[i+k]=k===3&&kind===4?255:buf[j]}return}
 let d=new DataView(buf.buffer,buf.byteOffset,buf.byteLength),a=0
 const rgb=n=>[(n>>11)*255/31,((n>>5)&63)*255/63,(n&31)*255/31],
 pack=i=>((p[i]>>3)<<11)|((p[i+1]>>2)<<5)|(p[i+2]>>3)
 let ids=new Int32Array(16)
 for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){
 let lo=99999,hi=-1,c0=0,c1=0,min=255,max=0,transparent=false
 for(let j=0;j<16;j++){
 let i=ids[j]=4*(Math.min(h-1,y+(j>>2))*w+Math.min(w-1,x+j%4))
 if(encode){let alpha=p[i+3];min=Math.min(min,alpha);max=Math.max(max,alpha)
 if(kind===1&&alpha<128){transparent=true;continue}
 let l=p[i]*3+p[i+1]*6+p[i+2];if(l<lo){lo=l;c1=pack(i)}if(l>hi){hi=l;c0=pack(i)}}}
 let alpha=a,pal=[]
 if(kind===5){
 if(encode){buf[a]=max;buf[a+1]=min;buf.fill(0,a+2,a+8)}
 let b=buf[a],c=buf[a+1],n=b>c?7:5;pal=[b,c]
 for(let j=1;j<n;j++)pal.push(((n-j)*b+j*c)/n)
 if(n===5)pal.push(0,255)}
 if(kind!==1)a+=8
 if(encode){if((c0>c1)===transparent)[c0,c1]=[c1,c0];d.setUint16(a,c0,true);d.setUint16(a+2,c1,true)}
 else{c0=d.getUint16(a,true);c1=d.getUint16(a+2,true)}
 let A=rgb(c0),B=rgb(c1),three=kind===1&&c0<=c1,blend=t=>A.map((v,k)=>v*(1-t)+B[k]*t)
 let colors=[A,B,blend(three?.5:1/3),three?[0,0,0]:blend(2/3)],bits=encode?0:d.getUint32(a+4,true)
 for(let j=0;j<16;j++){
 let i=ids[j],o=alpha+2+Math.floor(j*3/8),shift=(j*3)%8,k=(bits>>>(2*j))&3
 if(encode){
 let best=Infinity
 for(let q=0;q<(three?3:4);q++){let z=colors[q],err=(z[0]-p[i])**2+(z[1]-p[i+1])**2+(z[2]-p[i+2])**2;if(err<best){best=err;k=q}}
 if(three&&p[i+3]<128)k=3;bits|=k<<(2*j)
 if(kind===3){let b=alpha+(j>>1);buf[b]=(j%2?buf[b]:0)|(Math.round(p[i+3]/17)<<((j%2)*4))}
 if(kind===5){let q=0;for(let t=1;t<8;t++)if(Math.abs(pal[t]-p[i+3])<Math.abs(pal[q]-p[i+3]))q=t;buf[o]|=q<<shift;if(shift>5)buf[o+1]|=q>>(8-shift)}
 }else if(x+j%4<w&&y+(j>>2)<h){
 p[i]=colors[k][0];p[i+1]=colors[k][1];p[i+2]=colors[k][2];p[i+3]=kind===5?pal[((buf[o]|buf[o+1]<<8)>>shift)&7]:kind===3?17*((buf[alpha+(j>>1)]>>((j%2)*4))&15):three&&k===3?0:255
 }}
 if(encode)d.setUint32(a+4,bits,true);a+=8
 }}

window.readRage=readRage})()
