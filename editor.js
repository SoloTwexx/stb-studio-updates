(()=>{const {T,OrbitControls,TransformControls,GLTFLoader,GLTFExporter,OBJLoader}=window.libs,readRage=window.readRage,native=new Map(),links=new WeakMap()
const archiveOf=new WeakMap();const $=id=>document.getElementById(id), msg=s=>$('status').textContent=s,
btn=(id,fn)=>$(id).onclick=async()=>{try{await fn()}catch(e){msg(e.message)}},
file=accept=>new Promise(ok=>{let i=document.createElement('input');i.type='file';i.accept=accept;i.onchange=()=>ok(i.files[0]);i.click()}),
download=(name,data)=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
let view=$('view'),scene=new T.Scene(),root=new T.Group(),cam=new T.PerspectiveCamera(42,1,.01,5000),r=new T.WebGLRenderer({antialias:true,alpha:true}),el=r.domElement
r.setPixelRatio(Math.min(devicePixelRatio,2));view.prepend(el)
let orbit=new OrbitControls(cam,el),g=new TransformControls(cam,el),sun=new T.DirectionalLight(0xfff3e5,2.4)
sun.position.set(5,9,4);scene.add(root,g.getHelper(),new T.GridHelper(40,80,0x597789,0x3a4b59),new T.HemisphereLight(0xffffff,0x97b1cb,2),sun)
new ResizeObserver(()=>{let w=view.clientWidth,h=view.clientHeight;cam.aspect=w/h;cam.updateProjectionMatrix();r.setSize(w,h)}).observe(view)
r.setAnimationLoop(()=>r.render(scene,cam))
function fit(){let b=new T.Box3();root.traverseVisible(m=>{if(m.isMesh)b.expandByObject(m)});let d=Math.max(1,b.getSize(new T.Vector3()).length());b.getCenter(orbit.target);cam.position.copy(orbit.target).addScaledVector(new T.Vector3(.9,.55,1.2),d/Math.min(1,cam.aspect));orbit.update()}
btn('fit',fit)
let obj,parts=[],part,mat,c,ctx,undo=[],painting=false,down=false,stamp,mode='translate'
const meshes=o=>{let a=[];o?.traverse(m=>{if(m.isMesh)a.push(m)});return a}
function tool(t){painting=t==='paint';stamp=null;g.enabled=!painting;g.getHelper().visible=!painting&&!!obj;orbit.enabled=!painting;if(!painting){if(obj&&!g.object)g.attach(obj);mode=t;g.setMode(t)}
for(let k of ['translate','rotate','scale','paint'])$(k).classList.toggle('on',k===t)}
for(let k of ['translate','rotate','scale'])btn(k,()=>tool(k))
btn('paint',()=>tool(painting?mode:'paint'))
for(let [key,label] of [['position','Position'],['rotation','Rotation °'],['scale','Échelle']]){
 let row=document.createElement('div');row.className='row';$('axes').append(Object.assign(document.createElement('label'),{textContent:label+'   X / Y / Z'}),row)
 for(let axis of 'xyz'){let i=document.createElement('input');Object.assign(i,{type:'number',step:key==='rotation'?5:.1,id:key+axis});row.append(i);i.onchange=()=>{if(obj&&Number.isFinite(i.valueAsNumber))obj[key][axis]=i.valueAsNumber*(key==='rotation'?Math.PI/180:1)}}
}
function sync(){for(let k of ['position','rotation','scale'])for(let a of 'xyz')$(k+a).value=obj?+(obj[k][a]*(k==='rotation'?180/Math.PI:1)).toFixed(4):''}
g.addEventListener('objectChange',sync);g.addEventListener('dragging-changed',e=>orbit.enabled=!e.value&&!painting)
const thumb=$('uv').getContext('2d')
function preview(){thumb.clearRect(0,0,512,512);if(c)thumb.drawImage(c,0,0,512,512)}
function surface(){
 tool(mode);undo=[];part=parts[$('parts').selectedIndex];mat=part?.mat;c=ctx=null
 if(mat){c=document.createElement('canvas');let t=links.get(mat),img=t?(t.edit||t.get()):mat.map?.image;c.width=img?.width||2048;c.height=img?.height||2048;ctx=c.getContext('2d')
 if(img)ctx.drawImage(img,0,0);else{ctx.fillStyle='#'+mat.color.getHexString();ctx.fillRect(0,0,c.width,c.height)}
 msg(part.mesh.geometry.attributes.uv?'Texture '+c.width+' × '+c.height+' • Dessine aussi sur la vignette':'Sans UV • couleur unie uniquement')}
 preview();inspectMesh()
}
$('parts').onchange=()=>{surface();options()}
function select(o){$('filter').value='';if(obj!==o){$('solo').classList.remove('on');native.get(obj)?.records.forEach(r=>r.m.visible=r.lod===Number($('lod').value))}obj=o;let pack=archiveOf.get(o);$('brabo').textContent=pack?(pack.conf?'Brabo • '+pack.conf.split('/').pop():'Aucune config Brabo détectée'):'';$('patch').disabled=!pack;g.detach();if(o)g.attach(o);sync();$('name').value=o?.name||'';$('objects').replaceChildren()
 for(let item of root.children){let b=document.createElement('button');b.textContent=item.name;b.className=item===o?'on':'';b.onclick=()=>select(item);$('objects').append(b)}
 parts=[];$('parts').replaceChildren()
 for(let m of meshes(o))for(let material of [].concat(m.material)){if(parts.some(p=>p.mat===material))continue
 parts.push({mesh:m,mat:material});$('parts').add(new Option(material.name||m.name||'Surface '+parts.length))}
 if(pack&&!native.get(o).records.length&&!links.has(parts[0]?.mat)){let t=native.get(o).textures[0];if(t)links.set(parts[0].mat,t)}
 surface();options()}
$('name').onchange=()=>{if(obj){obj.name=$('name').value;select(obj)}}
function add(o,name){o.name=name;root.add(o);select(o)}
function block(x,y,z,color){return new T.Mesh(new T.BoxGeometry(x,y,z),new T.MeshStandardMaterial({color}))}
for(let [id,label,geo] of [['box','Bloc',new T.BoxGeometry()],['plate','Panneau',new T.BoxGeometry(1.5,1,.04)],['tube','Cylindre',new T.CylinderGeometry(.5,.5,1,48)],['ball','Sphère',new T.SphereGeometry(.5,48,32)]]){
 btn(id,()=>{let m=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xbac8d4}));m.position.y=.5;add(m,label+' '+(root.children.length+1));fit()})}
btn('copy',()=>{if(obj){let o=obj.clone();for(let m of meshes(o))m.material=Array.isArray(m.material)?m.material.map(x=>x.clone()):m.material.clone();o.position.x+=.6;add(o,obj.name+' copie')}})
btn('del',()=>{if(archiveOf.has(obj))throw Error('Utilise Vider la scène pour retirer le pack complet.');if(obj){root.remove(obj);native.delete(obj)}select(root.children[0])})
btn('clear',()=>{if(confirm('Vider la scène sans sauvegarder ?')){resetScene();fit()}})
function push(){if(obj===demo)demoTouched=true;if(undo.length>=3)undo.shift();undo.push([ctx.getImageData(0,0,c.width,c.height),mat.color.clone()])}
function apply(){
 if(part.mesh.geometry.attributes.uv){
 if(mat.map?.image!==c){let old=mat.map,t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.flipY=old?.flipY??true;if(old){for(let k of ['offset','repeat','center'])t[k].copy(old[k]);for(let k of ['rotation','wrapS','wrapT','channel'])t[k]=old[k]}mat.map=t}
 mat.map.needsUpdate=true;mat.color.set(0xffffff)}
 if(links.has(mat)){let t=links.get(mat);t.edit=c;for(let o of root.children)for(let m of meshes(o))for(let v of [].concat(m.material))if(links.get(v)===t){v.map=mat.map;v.needsUpdate=true}}mat.needsUpdate=true;preview()}
btn('fill',()=>{if(!ctx)return;push();ctx.fillStyle=$('color').value;ctx.fillRect(0,0,c.width,c.height);mat.color.set(ctx.fillStyle);apply()})
btn('undo',()=>{if(undo.length){let [im,col]=undo.pop();ctx.putImageData(im,0,0);apply();mat.color.copy(col)}})
btn('png',()=>{if(c)c.toBlob(b=>download('livree.png',b))})
for(let id of ['tex','logo'])btn(id,async()=>{if(!ctx)return;let image=await createImageBitmap(await file('image/png,image/jpeg,image/webp'))
 if(id==='logo'){tool('paint');stamp=image;msg('Clique sur la vignette ou sur la surface 3D pour placer le logo.')}else{push();ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(image,0,0,c.width,c.height);apply()}})
let ray=new T.Raycaster(),last
function draw(e,start){
 if(!ctx||!part.mesh.geometry.attributes.uv)return
 let rect=e.currentTarget.getBoundingClientRect(),u=(e.clientX-rect.left)/rect.width,v=(e.clientY-rect.top)/rect.height
 if(e.currentTarget===el){ray.setFromCamera(new T.Vector2(2*u-1,1-2*v),cam);let h=ray.intersectObject(root,true).find(hit=>{for(let m=hit.object;m;m=m.parent)if(!m.visible)return false;return true})
 let hitMat=h&&([].concat(h.object.material)[h.face.materialIndex]||h.object.material);if(!h?.uv||(hitMat!==mat&&(!links.has(mat)||links.get(hitMat)!==links.get(mat)))){last=null;return}
 if(mat.map){mat.map.updateMatrix();mat.map.transformUv(h.uv)}else h.uv.y=1-h.uv.y
 u=h.uv.x;v=h.uv.y}
 if(!down){if(!start)return;push();down=true;e.currentTarget.setPointerCapture(e.pointerId)}
 let x=u*c.width,y=v*c.height,s=+$('size').value
 if(stamp){let w=s*5,h=w*stamp.height/stamp.width;ctx.drawImage(stamp,x-w/2,y-h/2,w,h);down=false}
 else{ctx.fillStyle=ctx.strokeStyle=$('color').value;ctx.lineWidth=s;ctx.beginPath();ctx.arc(x,y,s/2,0,Math.PI*2);ctx.fill()
 if(last&&Math.hypot(x-last.x,y-last.y)<c.width*.08){ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(x,y);ctx.stroke()}last={x,y}}
 apply()}
for(let a of [el,$('uv')]){
 a.onpointerdown=e=>{if(e.button===0&&(a!==el||painting))draw(e,true)}
 a.onpointermove=e=>{if(down)draw(e,false)}
 a.onpointerup=a.onpointercancel=()=>{down=false;last=null}}

function dirty(rec){
 rec.obj.updateMatrix()
 return rec.records.some(r=>r.m.position.lengthSq()>0)||rec.textures.some(t=>t.edit)||!!(rec.records.length&&!rec.obj.matrix.equals(new T.Matrix4()))
}
function resetScene(){
 g.detach()
 root.traverse(m=>{if(m.isMesh){m.geometry.dispose();for(let x of [].concat(m.material)){x.map?.dispose();x.dispose()}}})
 root.clear();native.clear();select()
}
function supportedPath(n){return !n.startsWith('/')&&!n.includes('\\')&&!n.includes(':')&&!n.split('/').some(s=>s==='.'||s==='..')&&!/[\x00-\x1f]/.test(n)}
async function openZip(f){
 if(f.size>400*1024**2)throw Error('ZIP supérieur à 400 Mio.')
 msg('Lecture de '+f.name+'…')
 await new Promise(ok=>setTimeout(ok,50))
 const raw=new Uint8Array(await f.arrayBuffer()),entries=[]
 window.libs.unzipSync(raw,{filter:e=>{if(supportedPath(e.name)&&!/(__MACOSX|\/\._)/.test(e.name))entries.push(e);return false}})
 const leaf=p=>p.split('/').pop(),lower=e=>leaf(e.name).toLowerCase()
 let ytd=entries.filter(e=>/\.ytd$/i.test(e.name))
 let bodies=entries.filter(e=>/\.yft$/i.test(e.name)&&!/_hi\.yft$/i.test(e.name)&&ytd.some(y=>lower(y)===lower(e).replace(/yft$/,'ytd')))
 if(bodies.length!==1)throw Error('Choisis un ZIP contenant un seul véhicule avec YFT et YTD du même nom.')
 let model=bodies[0],base=lower(model).slice(0,-4),hi=entries.find(e=>lower(e)===base+'_hi.yft')
 if($('quality').value==='hi'&&hi)model=hi
 const conf=entries.find(e=>lower(e)===base+'.config.lua')
 ytd.sort((a,b)=>Number(lower(b)===base+'.ytd')-Number(lower(a)===base+'.ytd'))
 const wanted=[model,...ytd]
 if(wanted.length>16||wanted.reduce((a,e)=>a+e.originalSize,0)>420*1024**2)throw Error('Ensemble de modèles trop volumineux.')
 if(root.children.length&&!(root.children.length===1&&root.children[0]===demo&&!demoTouched)&&!confirm('Remplacer la scène ? Exporte tes modifications avant de continuer.'))return
 let files=window.libs.unzipSync(raw,{filter:e=>wanted.some(x=>x.name===e.name)})
 let pack={base,conf:conf?.name,all:[]}
 for(let e of wanted){
 let b=files[e.name];if(!b||b.length!==e.originalSize)throw Error('Entrée ZIP incomplète')
 msg('Ouverture de '+leaf(e.name)+'…');await new Promise(ok=>setTimeout(ok,16))
 let rec=readRage(b.byteOffset===0&&b.byteLength===b.buffer.byteLength?b.buffer:b.slice().buffer,leaf(e.name))
 rec.source=e.name;rec.obj.name=rec.name;rec.obj.visible=!!rec.records.length
 pack.all.push(rec);archiveOf.set(rec.obj,pack)
 }
 let [body,...dicts]=pack.all,table=new Map(),maps=new Map(),hits=0
 for(let r of [...dicts,body])for(let t of r.textures)if(!table.has(t.title.toLowerCase()))table.set(t.title.toLowerCase(),t)
 let focus=-1
 for(let [i,item] of body.records.entries()){
 let {m,label}=item;if(!m.visible)continue
 let t=table.get(label.toLowerCase())
 if(!t||/vehicle_generic_(smallspecmap|specmap|blank)/i.test(label)){m.material.color.setHex(0x9caab5);continue}
 if(!maps.has(t)){
 let img=t.small();if(!img)continue
 let map=new T.CanvasTexture(img);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 maps.set(t,map)
 }
 m.material.map=maps.get(t);links.set(m.material,t);hits++
 if(focus<0&&/(_sign_|livery)/i.test(label))focus=i
 }
 resetScene()
 for(let rec of pack.all){native.set(rec.obj,rec);root.add(rec.obj)}
 select(body.obj);if(focus>=0){$('parts').selectedIndex=focus;surface();options()}
 fit();msg(body.name+' • '+hits+' surfaces texturées • '+dicts.length+' YTD • '+(conf?'Configuration Brabo détectée':'Sans fichier .config.lua'))
}
btn('patch',async()=>{
 const pack=archiveOf.get(obj);if(!pack)throw Error('Sélectionne un véhicule ou un dictionnaire importé depuis un ZIP.')
 const changed=pack.all.filter(r=>root.children.includes(r.obj)&&dirty(r))
 if(!changed.length)throw Error('Aucun changement GTA à exporter. Vérifie la texture associée.')
 if(!confirm('Exporter uniquement les fichiers modifiés ?\n'+changed.map(r=>r.name).join('\n')+'\nLes collisions et les scripts restent inchangés.'))return
 const files=Object.create(null)
 for(let r of changed)files[r.source]=new Uint8Array(await r.save().arrayBuffer())
 download(pack.base+'_PATCH.zip',window.libs.zipSync(files,{level:0}))
 msg(changed.length+' fichier(s) GTA exporté(s) • chemins conservés')
})
btn('open',async()=>{let f=await file('.obj,.glb,.stb,.atome,.yft,.ydr,.ytd,.zip'),o
 if(/\.zip$/i.test(f.name)){try{$('open').disabled=true;await openZip(f)}finally{$('open').disabled=false}return}
 if(/\.y(ft|dr|td)$/i.test(f.name)){let info=readRage(await f.arrayBuffer(),f.name);native.set(info.obj,info);add(info.obj,f.name);if(!info.records.length)bindTexture();fit();return}
 if(/\.(stb|atome)$/i.test(f.name)){o=await new T.ObjectLoader().parseAsync(JSON.parse(await f.text()));if(!o.isGroup||!confirm('Remplacer la scène actuelle ?'))return;resetScene();root.add(...[...o.children]);select(root.children[0]);fit();return}
 if(/\.obj$/i.test(f.name))o=new OBJLoader().parse(await f.text())
 else{let manager=new T.LoadingManager();manager.setURLModifier(u=>{if(!/^(blob:|data:)/.test(u))throw Error('Ressource externe refusée');return u});o=(await new GLTFLoader(manager).parseAsync(await f.arrayBuffer(),'')).scene;let group=new T.Group();group.add(...[...o.children]);o=group}
 if(!meshes(o).length)throw Error('Aucun maillage');add(o,f.name);fit()})
btn('out',async()=>download('scene.glb',await new GLTFExporter().parseAsync(root,{binary:true})))
btn('save',()=>{if(root.children.some(o=>native.has(o))&&!confirm('Le projet conserve la scène visuelle uniquement. Pour conserver le format GTA, utilise Exporter GTA avant de fermer. Continuer ?'))return;download('scene.stb',JSON.stringify(root.toJSON()))})
function inspectMesh(){
 const rows=native.get(obj)?.records||[],current=rows.find(x=>x.m===part?.mesh)
 $('mesh').hidden=!current;if(!current)return
 $('lod').replaceChildren(...Array.from(new Set(rows.map(r=>r.lod)),l=>new Option('LOD '+l,l)))
 $('lod').value=current.lod
 rows.forEach(r=>r.m.visible=$('solo').classList.contains('on')?r===current:r.lod===current.lod)
 for(let a of 'xyz')$('m'+a).value=current.m.position[a]
 $('stats').textContent=current.n+' sommets · '+Math.floor(current.m.geometry.index.count/3)+' triangles'
}
for(let a of 'xyz')$('m'+a).onchange=e=>{let v=e.target.valueAsNumber;if(Number.isFinite(v)&&Math.abs(v)<=100)part.mesh.position[a]=v;inspectMesh()}
btn('resetPiece',()=>{part.mesh.position.set(0,0,0);inspectMesh()})
btn('solo',()=>{$('solo').classList.toggle('on');inspectMesh()})
$('lod').onchange=()=>{let row=native.get(obj).records.find(r=>r.lod===Number($('lod').value));$('parts').selectedIndex=parts.findIndex(p=>p.mesh===row.m);$('parts').onchange()}
$('filter').oninput=e=>{for(let b of $('objects').children)b.hidden=!b.textContent.toLowerCase().includes(e.target.value.toLowerCase())}
btn('grid',()=>{let grid=scene.children.find(o=>o.type==='GridHelper');grid.visible=!grid.visible})
btn('wire',()=>{let on=$('wire').classList.toggle('on');for(let m of meshes(root))for(let material of [].concat(m.material))material.wireframe=on})
for(let [id,x,y,z] of [['topView',0,1,.00001],['frontView',0,0,1],['sideView',1,0,0]])btn(id,()=>{let dist=cam.position.distanceTo(orbit.target);cam.position.copy(orbit.target).addScaledVector(new T.Vector3(x,y,z),dist);orbit.update()})
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select'))return;let id=({g:'translate',r:'rotate',s:'scale',f:'fit'})[e.key.toLowerCase()];if(typeof id==='string')$(id).click()})
let demoTouched=false,demo=new T.Group()
g.addEventListener('objectChange',()=>{if(obj===demo)demoTouched=true})
function piece(m,x,y,z){m.position.set(x,y,z);demo.add(m);return m}
const teal=0x13b1ac,dark=0x101923
function shell(rows,color,name){
 let points=[],indices=[]
 for(let [x,h,w,b] of rows){
 let i=points.length/3
 for(let [y,z] of [[b,-w],[h-.07,-w*.94],[h,-w*.79],[h,w*.79],[h-.07,w*.94],[b,w]])points.push(x,y,z)
 for(let j=0;i&&j<6;j++){let a=i+j,b=i+(j+1)%6;indices.push(a-6,b-6,b,b,a,a-6)}
 }
 for(let i of [0,points.length/3-6])for(let j=1;j<5;j++)indices.push(i,i+j,i+j+1)
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(indices);geo.computeVertexNormals()
 let m=piece(new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,flatShading:true})),0,0,0);m.name=name
}
shell([[-2.15,.84,.83,.31],[-1.95,.94,.96,.19],[-1.36,1,.97,.18],[.55,.93,.91,.18],[1.35,.9,.97,.18],[2.05,.73,.89,.2],[2.17,.65,.81,.26]],teal,'Carrosserie')
shell([[-1.85,.99,.8,.88],[-.92,1.39,.79,.9],[-.61,1.44,.78,.9],[.16,1.42,.77,.9],[1.03,.96,.84,.88]],0x20354a,'Vitrage')
piece(block(1.02,.04,1.29,teal),-.33,1.435,0)
piece(block(.04,.25,1.43,dark),2.174,.429,0)
piece(block(.21,.055,1.79,dark),2.1,.22,0)
for(let sign of [-1,1]){
 piece(block(.07,.08,.53,0xeaffff),2.16,.592,sign*.55)
 piece(block(.06,.12,.58,0xdf1237),-2.15,.69,sign*.53)
 piece(block(1.95,.076,.12,dark),0,.193,sign*.905)
 piece(block(.19,.095,.23,teal),.53,1.057,sign*.883)
 piece(block(.075,.48,.045,teal),-.45,1.16,sign*.78)
 for(let x of [-1.4,1.39]){
 for(let [radius,depth,z,color] of [[.415,.27,.898,0x11151c],[.306,.024,1.035,0x8899ac],[.28,.025,1.04,dark],[.093,.04,1.06,teal]])piece(new T.Mesh(new T.CylinderGeometry(radius,radius,depth,48),new T.MeshStandardMaterial({color})),x,.415,z*sign).rotation.x=Math.PI/2
 for(let i=0;i<5;i++)piece(block(.055,.57,.018,0xaab8c5),x,.415,sign*1.058).rotation.z=i*Math.PI/5
 }}
add(demo,'STB GT · Démo');fit();cam.position.set(4.85,2.77,5.6);orbit.update();g.detach()
el.addEventListener('pointerdown',()=>{if(obj===demo&&!painting&&!g.object)g.attach(obj)})
function choices(){return root.children.flatMap(o=>(native.get(o)?.textures||[]).map(t=>({t,o})))}
function options(){let s=$('dict');s.replaceChildren(new Option('Associer une texture GTA…'));let all=choices();s.hidden=!all.length
 for(let {t,o} of all){let opt=new Option(t.title+' • '+o.name);s.add(opt);if(links.get(mat)===t)opt.selected=true}}
function bindTexture(){
 let all=choices(),i=$('dict').selectedIndex-1
 let t=i>=0?all[i]?.t:native.get(obj)?.textures[0]
 if(!mat||!t)return
 let map=new T.CanvasTexture(t.edit||t.get());map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 mat.map=map;mat.color.set(0xffffff);mat.needsUpdate=true;links.set(mat,t);surface();options()}
$('dict').onchange=bindTexture
btn('native',()=>{
 let rec=native.get(obj);if(!rec)throw Error('Sélectionne le fichier GTA original importé.')
 if(!confirm('Exporter '+rec.name+' ? Seuls les décalages de pièces du LOD modifié, les déplacements et échelles uniformes du modèle et ses textures intégrées liées sont écrits. Exporte séparément les YTD liés. Collisions et squelette inchangés.'))return
 download(rec.name,rec.save());msg('Copie GTA exportée • teste-la séparément avant utilisation.')})
window.studioOK=true})()
