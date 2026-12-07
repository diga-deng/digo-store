/* The three storefront tabs share deliberate selections, the existing wardrobe and checkout. */
const DayStore = (() => {
  const M=DigoDays, W=DayWardrobe, L=StoreLanguage, tr=L.t;
  const zh=()=>L.get()==="zh-CN";
  Object.assign(symbols,{up:'<path d="m6 14 6-6 6 6"/>',down:'<path d="m6 10 6 6 6-6"/>',mic:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"/>'});
  const conditions=['Time','With'], services=['Ride'];
  const choices={Time:['1h','2h','4h','6h','Day'], With:['Solo','Friends','Partner','Family'],Ride:['Walk','Transit','Drive','Ride'],Reserve:['Table','Tickets','Entry']};
  const readPrefs=() => (world.dayStore ||= {choices:{},delegated:{},worn:{},measures:{}});
  const prefs=() => readPrefs();
  const activeDay=() => world.plans[prefs().day];
  const facts=() => ({choices:prefs().choices,date:activeDay()?.date || M.today(),size:W.sizeFor(prefs()),measures:prefs().measures,weather:context.weather});
  const button=(doWhat,label,attrs='')=>'<button type="button" data-do="'+doWhat+'" '+attrs+'>'+(attrs.includes('data-id=') || doWhat==='choose' || label.includes('<')?label:tr(label))+'</button>';
  const action=(name,label,title)=>button(name,label,'aria-label="'+esc(tr(title || name))+'"');
  const input=(name,type,label,value='',extra='')=>'<label>'+esc(label==='Date' && type==='date' && zh()?'日期':tr(label))+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
  const name=p=>world.owned.some(record=>record.id===p.id)?M.publicName(p):L.product(M.publicName(p));
  const paths=new Set(['','scene','discover','series','wardrobe','me','days','world','plans','style','taste','product','search','account','references','brand']);
  const path=()=>route().split('/').filter(Boolean);
  const tab=()=>['me','days','account','plans'].includes(path()[0])?'me':['wardrobe','world'].includes(path()[0])?'wardrobe':'discover';
  let shown='', menu='', itemId='', brandId='', brandCat='', lastTab='', lastRoute='', bodyMode=false, activePart='', draft='', busy=false;
  let context={outings:[],origin:null,weather:null,status:'idle'}, contextKey='', contextRequest=0, deviceOrigin=null;
  let routedScenes=[], locating=false;
  let hold=null, blockClick=0, scrollLeft=0, recognition=null;
  const selected=()=>prefs().choices;
  function save() {
    delete prefs().choices.Activity; // Retire the old filter when updating a saved session.
    delete prefs().choices.Place;
    delete prefs().choices.Budget; // No chip sets a budget while most pieces have no price.
    delete prefs().placeInfo;
    const saved=prefs(), destination=getScene(saved.scene)?.outing;
    if(destination)saved.outing=destination;else delete saved.outing;
    const day=activeDay();
    if(day) Object.assign(day,{outing:destination || null,conditions:{...prefs().choices},delegated:{...prefs().delegated},sceneId:prefs().scene || null,worn:{...prefs().worn}});
    writeWorld();
  }
  function getScene(id) {
    if(!id)return null;
    if(!id.startsWith('outing-'))return sceneFor(id);
    return routedScenes.find(s=>s.id===id) || (prefs().outing?.id===id ? M.outingScene(prefs().outing,sceneFor) : null);
  }
  function sceneRows() {
    const c=prefs().choices;
    if(c.Time && routedScenes.length){
      const rows=routedScenes.map(s=>({s,why:M.sceneReasons(s,c)}));
      if(rows.some(x=>!x.why.length))return rows;
    }
    const frames=discoverFeed().map(({id})=>sceneFor(id)).filter(Boolean);
    const linked=sceneFor(path()[0]==='scene'?path()[1]:prefs().scene);
    if(linked && !frames.some(s=>s.id===linked.id)) frames.unshift(linked);
    return frames.map(s=>({s,why:M.sceneReasons(s,c)}));
  }
  function visibleScenes(){return sceneRows().filter(x=>!x.why.length).map(x=>x.s);}
  function mapBranches(){
    const visible=visibleScenes();
    if(!visible[0]?.outing)return discoverBranches.map(b=>({...b,scenes:b.scenes.filter(([id])=>visible.some(s=>s.id===id))})).filter(b=>b.scenes.length);
    const groups=new Map();
    for(const s of visible){
      const k=s.outing.kind;
      if(!groups.has(k))groups.set(k,{id:k,title:s.activity,cover:s.id,scenes:[]});
      groups.get(k).scenes.push([s.id,sceneLabel(null,s)]);
    }
    return [...groups.values()];
  }
  const scene=()=>getScene(shown);
  function pieces(s) {
    return [...new Set(s?.items || [])].map(id=>getProduct(id) || productFor(id)).filter(Boolean);
  }
  // A brand is the second way to browse: every piece of one label as a grid, reached from a piece.
  const unbranded=new Set(['Brand unverified','Added by you']);
  const everyPiece=()=>[...new Map([...products,...catalog].map(p=>[p.id,p])).values()];
  const brandKey=p=>{
    const b=p?.brand;if(!b || unbranded.has(b))return '';
    let h=5381;for(const ch of b)h=(h*33^ch.codePointAt(0))>>>0;
    return 'b'+h.toString(36);
  };
  const brandPieces=key=>key?everyPiece().filter(p=>brandKey(p)===key):[];
  const groups=[['top','Tops'],['bottom','Bottoms'],['dress','Dresses'],['other','Home']];
  const inRoom=id=>W.records().some(r=>r.id===id);
  const savedScene=id=>world.saved.find(x=>x.kind==='scene'&&x.id===id);
  function scenesWith(id){
    const seen=new Set();
    return visibleScenes().filter(s=>s.id!==shown&&(s.items||[]).includes(id)).filter(s=>{
      const label=sceneLabel(branchForScene(s.id),s);if(seen.has(label))return false;seen.add(label);return true;
    }).slice(0,4);
  }
  function lookup(id) {return W.records().find(x=>x.id===id)?.p || getProduct(id) || productFor(id);}
  function reasons(p,budget=false) { return M.pieceReasons(p,{...facts(),owned:W.records().some(r=>r.id===p.id&&r.owned),budget}); }
  function hidden() {
    const result=sceneRows().filter(x=>x.why.length).map(({s,why})=>[sceneLabel(branchForScene(s.id),s),why]);
    const used=new Set();
    for(const s of visibleScenes()) for(const p of pieces(s)) if(!used.has(p.id)) {
      used.add(p.id);const why=reasons(p,true);if(why.length) result.push([name(p),why]);
    }
    return result;
  }
  async function loadContext() {
    const c=prefs().choices, date=activeDay()?.date || '', mode=c.Ride || 'Drive', budget=M.minutes(c.Time);
    const key=JSON.stringify([date,mode,c.Time,deviceOrigin]);
    if(key===contextKey)return;
    contextKey=key;
    const request=++contextRequest;
    routedScenes=[];context={outings:[],origin:null,weather:context.weather,status:'loading'};
    const query=new URLSearchParams({date,mode,nearby:Number.isFinite(budget)?'1':'0'});
    if(Number.isFinite(budget))query.set('window',budget);
    if(deviceOrigin){query.set('lat',deviceOrigin.lat);query.set('lon',deviceOrigin.lon);}
    let data;
    try {
      const response=await fetch('/api/day-context?'+query);
      if(!response.ok)throw Error();
      data=await response.json();
    } catch {data={origin:null,weather:null,status:'unavailable'};}
    function apply(){
      if(request!==contextRequest)return;
      if(document.querySelector('.day-shell') && (hold || window.DigoSceneMap?.isOpen() || document.activeElement?.closest('.day-pop form,.day-description,.day-pop input'))){
        setTimeout(apply,300);return;
      }
      context={origin:data.origin,weather:data.weather,status:data.status};
      const places=Array.isArray(data.outings)?data.outings:[];
      routedScenes=M.variedOutings(places.map(p=>M.outingScene(p,sceneFor)).filter(Boolean));
      if(document.querySelector('.day-shell'))paint();
    }
    apply();
  }
  function useDeviceOrigin(){
    if(locating || !navigator.geolocation)return;
    locating=true;
    navigator.geolocation.getCurrentPosition(pos=>{
      locating=false;deviceOrigin={lat:pos.coords.latitude.toFixed(3),lon:pos.coords.longitude.toFixed(3)};contextKey='';paint();
    },()=>{locating=false;toast('Location unavailable. Using the approximate starting area.');},{timeout:9000,maximumAge:60000});
  }
  function chip(k,label,value,delegate=false) {
    const hint=services.includes(k) && prefs().scene && !prefs().didDelegate && !['Walk','Drive'].includes(value);
    return '<button type="button" data-menu="'+esc(k)+'" aria-expanded="'+(menu===k)+'" class="glass chip '+(delegate?'delegated':value?'selected':'')+(hint?' hold-teach':'')+'">'+esc(tr(label || k))+(value&&label===k?' · '+esc(k==='Budget'?'$'+value:L.choice(k,value)):'')+'</button>';
  }
  function bar() {
    const p=prefs(), c=p.choices, t=tab();
    if(bodyMode) return W.fields.map(k=>chip(k,k,formatMeasure(p.measures[k]))).join('');
    if(t==='me') return '';
    if(brandId){
      const have=new Set(brandPieces(brandId).map(x=>M.garment(x)));
      return '<span class="day-brand-slot">'+tr('Brand name')+'</span>'+groups.filter(([g])=>have.has(g)).map(([g,label])=>'<button type="button" data-do="brand-cat" data-value="'+g+'" aria-pressed="'+(brandCat===g)+'" class="glass chip '+(brandCat===g?'selected':'')+'">'+tr(label)+'</button>').join('');
    }
    if(t==='wardrobe') {
      const w=context.weather;
      return w?chip('Weather',w.degrees+'° · '+(zh() && w.condition==='Clear'?'晴':tr(w.condition)),true):'';
    }
    let html=chip('Time','Time',c.Time);
    if(p.expanded) html+=chip('With','With',c.With);
    if(c.Time) html+=chip('Ride','Ride',c.Ride,p.scene && p.delegated.Ride);
    const n=hidden().length;if(n) html+=chip('Hidden',zh()?'已隐藏 '+n:n+' hidden',false);
    return html;
  }
  function formatMeasure(cm) {
    if(!cm) return '';
    return prefs().unit==='in'?(Math.round(cm/2.54*10)/10)+' in':cm+' cm';
  }
  function nav() {
    return '<nav class="day-nav" aria-label="'+tr('Main navigation')+'">'+[['discover','/','Discover'],['wardrobe','/wardrobe','Try on'],['me','/me','Me']].map(([id,url,label])=>'<a href="#'+url+'" '+(id===tab()?'aria-current="page"':'')+'>'+tr(label)+'</a>').join('')+'</nav>';
  }
  function detail(p) {
    const why=reasons(p), price=Number.isInteger(p.price_cents)?storeMoney(p.price_cents,p.currency):'';
    const t=tab(), record=W.records().find(x=>x.id===p.id), own=record?.owned, key=brandKey(p), wearable=M.garment(p)!=='other';
    const facts=[p.material,p.color].filter(v=>v && !/^See the brand/.test(v)).map(v=>tr(v));
    let html='<aside class="day-detail glass-panel" aria-label="'+tr('Piece details')+'"><div class="detail-title"><h2>'+esc(name(p))+'</h2>'+action('close',icon('close'),'Close details')+'</div>'+
      (key?'<p class="day-brand-slot">'+tr('Brand name')+'</p>':'')+
      (facts.length?'<p>'+esc(facts.join(' · '))+'</p>':'')+
      (price?'<p>'+esc(price)+'</p>':'')+(getProduct(p.id)?.reference?'<p>'+tr('Reference piece')+'</p>':'')+
      (why.length?'<p>'+esc(why.map(L.reason).join(' · '))+'</p>':'');
    if(t==='me'){
      html+='<h3>'+tr('Care')+'</h3><p>'+esc(p.care?tr(p.care):tr('Care notes for this piece are not available yet.'))+'</p>'+
        '<h3>'+tr('Accessories')+'</h3><p>'+tr('Accessories for this piece are not available yet.')+'</p>'+
        (wearable?button('wear-owned',tr('Try it on'),'class="glass" data-id="'+esc(p.id)+'"'):'');
    } else if(t==='wardrobe'){
      if(!own)html+=button('remove',tr('Remove'),'class="glass" data-id="'+esc(p.id)+'"');
    } else {
      html+=record?'<button type="button" class="glass selected" disabled>'+tr(wearable?'In the fitting room':'Saved')+'</button>'
        :button('try',tr(wearable?'Add to fitting room':'Save'),'class="glass" data-id="'+esc(p.id)+'"');
      if(key && key!==brandId && brandPieces(key).length>1)html+='<a class="glass" href="#/brand/'+key+'">'+tr('See all from this brand')+'</a>';
      const also=scenesWith(p.id);
      if(also.length)html+='<h3>'+tr('Also in these scenes')+'</h3><div class="day-also">'+also.map(s=>button('result-scene',esc(tr(sceneLabel(branchForScene(s.id),s))),'class="glass" data-id="'+esc(s.id)+'"')).join('')+'</div>';
    }
    return html+'</aside>';
  }
  function outingCaption(s) {
    const c=prefs().choices, kept=!!savedScene(s.id);
    const keep='<button data-do="keep-scene" data-id="'+esc(s.id)+'" type="button" aria-pressed="'+kept+'">'+tr(kept?'Saved':'Save scene')+'</button>';
    if(!c.Time){
      const length=s.visit ?? M.visits[s.id]?.[1];
      return '<div class="outing-caption outing-fallback"><strong>'+tr(sceneLabel(branchForScene(s.id),s))+'</strong>'+(length?'<p>'+(zh()?'约 '+length+' 分钟':'About '+length+' min')+'</p>':'')+keep+'</div>';
    }
    const origin=context.origin;
    const locate=navigator.geolocation && !origin?.device ? '<button data-do="locate" type="button">'+tr('Use my location')+'</button>':'';
    if(!s.outing){
      const state=context.status;
      const message=state==='loading'?'Checking nearby routes…':state==='transit'?'Transit times unavailable':state==='no-origin'?'Starting area unavailable':state==='empty'||state==='ready'?'No confirmed trip fits this time':'Nearby routes unavailable';
      return '<div class="outing-caption outing-fallback"><strong>'+tr(sceneLabel(branchForScene(s.id),s))+'</strong><p>'+tr('Scene idea')+' · '+tr(message)+'</p><div class="outing-links">'+keep+locate+'</div></div>';
    }
    const p=s.outing, total=p.out+p.back+s.visit, mode=c.Ride==='Walk'?'Walk':c.Ride==='Ride'?'Ride by car':'Drive';
    const start=origin?.name, from=origin?.device?tr('Current location'):start?esc(start)+tr(' area'):tr('Approximate starting area');
    const time=zh()?'预计共 '+total+' 分钟 · '+tr(mode)+'往返 '+(p.out+p.back)+' 分钟 · 停留 '+s.visit+' 分钟':
      'About '+total+' min · '+(p.out+p.back)+' min round trip by '+(mode==='Walk'?'foot':'car')+' · '+s.visit+' min there';
    const maps=new URL('https://www.google.com/maps/dir/');
    maps.search=new URLSearchParams({api:'1',destination:s.address,travelmode:mode==='Walk'?'walking':'driving'});
    const source=p.article?'<a target="_blank" rel="noopener" href="https://en.wikivoyage.org/wiki/'+encodeURIComponent(p.article)+'">Wikivoyage</a>':'<a target="_blank" rel="noopener" href="https://www.geonames.org/">GeoNames</a>';
    return '<div class="outing-caption" data-outing="'+esc(s.id)+'"><strong>'+tr(s.activity)+'</strong><h2>'+esc(sceneLabel(null,s))+'</h2><p>'+time+'</p><small>'+tr('From ')+from+'</small><div class="outing-links"><a target="_blank" rel="noopener" href="'+esc(maps.href)+'">'+tr('Directions ↗')+'</a>'+keep+locate+'</div>'+
      '<small class="outing-credit"><span data-outing-credit>'+tr('Illustrative photo')+'</span> · '+source+' · <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OSM</a></small></div>';
  }
  function discover() {
    const s=scene();if(!s) return '<div class="day-empty glass-panel" role="status">'+tr('No scenes fit these conditions.')+'</div>';
    const items=pieces(s).filter(p=>!reasons(p,true).length);
    const hint=prefs().usedMap?'':'<small class="day-map-hint">'+tr('Choose a scene')+'</small>';
    const look=items.some(p=>M.garment(p)!=='other'&&!inRoom(p.id))?'<button type="button" class="day-look glass" data-do="try-look">'+tr('Try this look')+'</button>':'';
    const ring='<button class="day-ring '+(prefs().usedMap?'':'map-teach')+'" data-do="map" aria-haspopup="dialog" aria-label="'+tr('Open scene map')+'"><span aria-hidden="true"></span>'+hint+'</button>';
    return '<section class="day-poster" data-scene="'+esc(s.id)+'" aria-label="'+esc(tr(sceneLabel(branchForScene(s.id),s)))+'">'+ring+outingCaption(s)+
      '<aside class="day-rail" aria-label="'+tr('Scene pieces')+'">'+look+items.map(p=>'<button class="day-tile glass" data-do="item" data-id="'+esc(p.id)+'" aria-label="'+(zh()?'查看':'View ')+esc(name(p))+'" aria-expanded="'+(p.id===itemId)+'"><i aria-hidden="true"></i>'+W.art(p)+'</button>').join('')+'</aside>'+
      '<div class="day-arrows">'+action('prev',icon('up'),'Previous scene')+action('next',icon('down'),'Next scene')+'</div></section>';
  }
  function brandPage() {
    const all=brandPieces(brandId), list=all.filter(p=>!brandCat || M.garment(p)===brandCat);
    if(!all.length)return '<div class="day-empty glass-panel" role="status">'+tr('No pieces from this brand yet.')+'</div>';
    return '<section class="day-grid-page" aria-label="'+tr('Brand pieces')+'"><div class="day-grid">'+list.map(p=>'<button class="day-tile glass '+(inRoom(p.id)?'selected':'')+'" data-do="item" data-id="'+esc(p.id)+'" aria-label="'+(zh()?'查看':'View ')+esc(name(p))+'" aria-expanded="'+(p.id===itemId)+'">'+W.art(p)+'</button>').join('')+'</div></section>';
  }
  function mePage() {
    const records=W.records(), owned=records.filter(r=>r.owned), orders=Object.values(world.orders || {});
    const scenes=world.saved.filter(x=>x.kind==='scene');
    const tile=r=>'<button class="day-tile glass" data-do="item" data-id="'+esc(r.id)+'" aria-label="'+(zh()?'查看':'View ')+esc(name(r.p))+'" aria-expanded="'+(r.id===itemId)+'">'+W.art(r.p)+'</button>';
    const block=(title,body)=>'<section class="day-me-block glass-panel"><h2>'+tr(title)+'</h2>'+body+'</section>';
    const note=text=>'<p>'+tr(text)+'</p>';
    return '<section class="day-me" aria-label="'+tr('Me')+'">'+
      block('Orders',orders.length?'<p>'+(zh()?orders.length+' 笔订单':orders.length+(orders.length===1?' order':' orders'))+'</p>':note('No orders yet.')+'<small>'+tr('Order history and account sync are not connected yet.')+'</small>')+
      block('My wardrobe',(owned.length?'<div class="day-grid">'+owned.map(tile).join('')+'</div>':note('Pieces you buy or register appear here.'))+button('register','Register','class="glass" data-menu-anchor="Register"'))+
      block('Care & accessories',owned.length?owned.map(r=>button('item',esc(name(r.p)),'class="day-me-row" data-id="'+esc(r.id)+'"')).join('')+'<small>'+tr('Ordering care and accessories is not connected yet.')+'</small>':note('Care and accessories follow the pieces you own.'))+
      block('Body and face','<div class="day-me-actions"><a class="glass" href="#/wardrobe/body">'+tr('Set body measurements')+'</a>'+W.faceButton()+'</div>')+
      block('Saved scenes',scenes.length?'<div class="day-also">'+scenes.map(x=>button('result-scene',esc(tr(x.title || 'Scene')),'class="glass" data-id="'+esc(x.id)+'"')).join('')+'</div>':note('Scenes you save appear here.'))+
      block('Settings','<div class="day-me-setting"><span>'+tr('Language')+'</span>'+L.selector()+'</div>')+
      '</section>';
  }
  function paint() {
    loadContext();
    const p=prefs(), t=tab(), r=route();
    if(lastTab!==t || lastRoute!==r) {
      if(lastTab!==t)bodyMode=false;
      stopVoice();menu='';itemId='';scrollLeft=0;
      const [part,id]=path();
      if(part==='scene'||part==='series') {if(getScene(id)){shown=id;p.scene=id;save();}}
      if(part==='discover' && id) shown=discoverBranches.find(b=>b.id===id)?.scenes[0][0] || shown;
      if(part==='product' && id) itemId=id;
      brandId=part==='brand' && /^b[a-z0-9]+$/.test(id || '')?id:'';if(!brandId || !brandPieces(brandId).some(p=>M.garment(p)===brandCat))brandCat='';
      if(t==='wardrobe' && id==='body') bodyMode=true;
      lastTab=t;lastRoute=r;
    }
    const visible=visibleScenes();
    if(!visible.some(s=>s.id===shown)) shown=visible.find(s=>s.id===p.scene)?.id || visible.find(s=>s.id===world.browse?.discover)?.id || visible[0]?.id || '';
    const background=scene() || getScene(p.scene) || sceneFor('meeting');
    const corner=bodyMode?action('done',icon('check'),'Return to wardrobe'):brandId?action('back',icon('close'),'Back to the scene'):t==='wardrobe'?'<button class="day-corner glass" data-menu="Closet" aria-label="'+tr('Closet')+'">'+icon('shirt')+'</button>':'';
    const existing=document.querySelector('.day-bar'); if(existing) scrollLeft=existing.scrollLeft;
    document.body.classList.add('day-open');
    document.documentElement.lang=L.get();
    document.title=tr('DIGO — A life that feels like you');
    const skip=document.querySelector('.skip');if(skip)skip.textContent=tr('Skip to content');
    document.querySelector('#app').innerHTML='<div class="day-shell" data-tab="'+t+'"'+(brandId?' data-brand':'')+'><img class="day-backdrop" alt="" draggable="false" src="'+esc(background.image)+'" style="object-position:'+(background.position || [.5,.5]).map(n=>n*100+'%').join(' ')+'"><header class="day-head"><div class="store-brand"><a class="day-logo" href="#/" aria-label="'+tr('DIGO home')+'">DIGO</a></div><div class="day-bar" aria-label="'+tr(bodyMode?'Body measurements':'Conditions')+'">'+bar()+'</div><div class="day-corner-wrap">'+corner+'</div></header><main id="main" class="day-main">'+(brandId?brandPage():t==='discover'?discover():t==='me'?mePage():W.page(p,facts(),bodyMode,activePart,draft))+(itemId && lookup(itemId)?detail(lookup(itemId)):'')+'</main>'+nav()+'<div id="day-menu-root"></div></div>';
    document.querySelector('.day-bar').scrollLeft=scrollLeft;
    if(menu) showPanel(false);
    if(t==='discover' && !brandId && scene()?.outing)DayOutingPhoto.show(scene().outing);
  }
  function stopVoice() { if(recognition){recognition.stop();recognition=null;} }
  function render() {
    if(!paths.has(path()[0] || '')) {document.body.classList.remove('day-open');lastRoute='';menu='';itemId='';return false;}
    paint(); return true;
  }
  function mapChoice(id) {
    if(!visibleScenes().some(s=>s.id===id)) return;
    prefs().scene=id;prefs().usedMap=true;shown=id;save();navigate('/scene/'+id);
  }
  function step(direction) {
    const all=visibleScenes();if(all.length<2)return;
    const i=all.findIndex(s=>s.id===shown);
    shown=all[(i+direction+all.length)%all.length].id;
    if(path()[0]==='scene'||path()[0]==='series') {history.replaceState(null,'','#/');lastRoute='/';}
    if(prefs().scene&&prefs().scene!==shown){prefs().scene=null;prefs().delegated={};for(const k of services)if(k!=='Ride'||!prefs().choices.Time)delete prefs().choices[k];}
    world.browse={...world.browse,discover:shown};save();menu='';itemId='';paint();
  }
  function option(k,value,label=value) {
    const on=String(selected()[k] || '')===String(value);
    return button('choose',esc(L.choice(k,label))+(on?' <span aria-hidden="true">✓</span>':''),'data-key="'+esc(k)+'" data-value="'+esc(value)+'" aria-pressed="'+on+'"');
  }
  function jump(k) {
    const c=prefs().choices,d=activeDay(),s=getScene(prefs().scene) || scene(), handoff=d?.handoff || prefs().handoff || {};
    const place=s?.outing?.name || s?.city || context.origin?.name, destination=handoff.venue || s?.address || d?.address || s?.city;
    if(k==='Ride' && !destination)return '';
    if(k==='Ride' && c.Ride==='Ride'){
      const url=new URL('https://m.uber.com/ul/');url.searchParams.set('action','setPickup');url.searchParams.set('pickup','my_location');url.searchParams.set('dropoff[formatted_address]',destination);
      return '<a href="'+esc(url.href)+'" target="_blank" rel="noopener">'+tr('Open ride ↗')+'</a>';
    }
    if(k==='Ride' && c.Ride){
      const url=new URL('https://www.google.com/maps/dir/');url.search=new URLSearchParams({api:'1',destination,travelmode:({Walk:'walking',Drive:'driving',Transit:'transit'})[c.Ride] || 'driving'});
      return '<a href="'+esc(url.href)+'" target="_blank" rel="noopener">'+tr('Directions ↗')+'</a>';
    }
    if(k==='Reserve' && c.Reserve){
      const details=button('handoff','Booking details');
      const venue=handoff.venue || d?.venue || s?.venue;
      const booking=handoff.url || d?.bookingUrl || s?.bookingUrl;
      let url;
      if (booking && /^https:\/\//i.test(booking)) url=new URL(booking);
      else if(c.Reserve==='Table' && venue) url=new URL('https://www.opentable.com/s');
      if(!url) return details;
      const date=d?.date || handoff.date || M.today(), time=handoff.time || d?.time, count=handoff.people || d?.partySize;
      if(venue)url.searchParams.set('term',[venue,place].filter(Boolean).join(' '));
      if(time)url.searchParams.set('dateTime',date+'T'+time);else url.searchParams.set('date',date);
      if(count)url.searchParams.set('covers',count);
      return details+'<a href="'+esc(url.href)+'" target="_blank" rel="noopener">'+tr('Open booking ↗')+'</a>';
    }
    return '';
  }
  function panelContent() {
    const k=menu,c=selected(),p=prefs();
    if(k==='Hidden')return hidden().map(([title,why])=>'<p><b>'+esc(tr(title))+'</b><small>'+esc(why.map(L.reason).join(' · '))+'</small></p>').join('');
    if(k==='Weather')return '<p>'+esc(context.weather?(context.origin?.name || '')+' · '+(activeDay()?.date || tr('Now')):tr('Weather unavailable'))+'</p>';
    if(choices[k])return choices[k].map(v=>option(k,v)).join('')+(services.includes(k)?jump(k):'');
    if(k==='AddTop' || k==='AddBottom'){
      const list=layerChoices(k==='AddTop'?'top':'bottom');
      return list.length?'<div class="day-grid">'+list.map(x=>'<button class="day-tile glass" data-do="layer-pick" data-id="'+esc(x.id)+'" aria-label="'+esc(name(x))+'">'+W.art(x)+'</button>').join('')+'</div>'
        :'<p>'+tr(k==='AddTop'?'No tops from this scene or brand yet.':'No bottoms from this scene or brand yet.')+'</p>';
    }
    if(W.fields.includes(k))return '<form data-form="measure">'+input('value','number',tr(k)+' · '+(p.unit==='in'?'in':'cm'),formatMeasure(p.measures[k]).split(' ')[0],'min="0.1" step="0.1" max="'+(p.unit==='in'?'137.7':'350')+'" required')+'<button>'+tr('Apply')+'</button></form>'+button('unit',p.unit==='in'?'Use cm':'Use inches')+(p.measures[k]?button('clear-measure','Clear'):'');
    if(k==='Size') {
      const chartItems=['top','bottom'].map(r=>W.current(r,p)).filter(Boolean);
      const sizes=[...new Set(chartItems.flatMap(r=>r.p.availableSizes || r.p.sizeChart?.map(s=>s.size) || []))];
      return (sizes.length?sizes:['XS','S','M','L','XL']).map(v=>button('size',v,'data-value="'+esc(v)+'" aria-pressed="'+(W.sizeFor(p)===v)+'"')).join('');
    }
    if(k==='Buy')return ['top','bottom'].filter(r=>W.current(r,p) && !(r==='bottom'&&M.garment(W.current('top',p)?.p||{})==='dress')).map(r=>button('buy-one',esc(name(W.current(r,p).p)),'data-row="'+r+'"')).join('') || '<p>'+tr('No pieces selected.')+'</p>';
    if(k==='Booking'){
      const d=activeDay(),h=d?.handoff || prefs().handoff || {};
      return '<form data-form="handoff">'+input('venue','text','Venue',h.venue || '', 'maxlength="120"')+input('date','date','Date',d?.date || h.date || M.today())+input('time','time','Time',h.time || '')+input('people','number','Guests',h.people || '', 'min="1" max="99"')+input('url','url','Venue booking URL',h.url || '', 'placeholder="https://…"')+'<button>'+tr('Save')+'</button></form>';
    }
    if(k==='Closet')return action('body','Body','Set body measurements')+action('register','Register','Register your own garment')+W.records().map(r=>button('closet-item',esc(name(r.p)),'data-id="'+esc(r.id)+'"')).join('');
    if(k==='Register')return '<form data-form="own">'+input('name','text','Name','','required maxlength="80"')+'<label>'+tr('Garment')+'<select name="slot"><option value="Top">'+tr('Top')+'</option><option value="Bottom">'+tr('Bottom')+'</option><option value="Dress">'+tr('Dress')+'</option></select></label><label>'+tr('Photo')+'<input type="file" accept="image/*" name="photo"></label><button>'+tr('Save')+'</button></form>';
    return '';
  }
  // An empty layer offers pieces from the scene being dressed for and from the labels already on the body.
  function layerChoices(which){
    const p=prefs(), s=getScene(p.scene) || scene(), worn=['top','bottom'].map(r=>W.current(r,p)?.p).filter(Boolean);
    const keys=new Set(worn.map(brandKey).filter(Boolean));
    const pool=[...pieces(s),...everyPiece().filter(x=>keys.has(brandKey(x)))];
    return [...new Map(pool.map(x=>[x.id,x])).values()].filter(x=>{const g=M.garment(x);return (g===which || which==='top'&&g==='dress') && !inRoom(x.id);}).slice(0,12);
  }
  function showPanel(focus=true) {
    const root=document.querySelector('#day-menu-root');if(!root)return;
    root.innerHTML=menu?'<section class="day-pop glass-panel" aria-label="'+esc(tr(menu))+'">'+panelContent()+'</section>':'';
    position();
  }
  function position() {
    const panel=document.querySelector('.day-pop');
    if(!panel || !menu)return;
    const anchor=document.querySelector('[data-menu="'+menu+'"]') || document.querySelector(menu==='Register'?'[data-menu="Closet"],[data-menu-anchor="Register"]':'[data-menu="Reserve"]');
    if(!anchor)return;
    const a=anchor.getBoundingClientRect(), width=panel.offsetWidth;
    const left=Math.max(8,Math.min(innerWidth-width-8,a.left+(a.width-width)/2));
    panel.style.left=left+'px';
    if(a.top>innerHeight*.55){panel.style.bottom=(innerHeight-a.top+6)+'px';panel.style.top='auto';}
    else {panel.style.top=(a.bottom+6)+'px';panel.style.bottom='auto';}
    panel.style.maxHeight=Math.max(80,a.top>innerHeight*.55?a.top-22:innerHeight-a.bottom-65)+'px';
  }
  function setMenu(k) {
    itemId='';menu=menu===k?'':k;
    if(W.fields.includes(k))activePart=menu || '';
    paint();
    document.querySelector('[data-menu="'+k+'"]')?.focus({preventScroll:true});
  }
  function choose(k,value) {
    const c=selected();if(c[k]===value || value==='')delete c[k];else c[k]=value;
    {
      const p=prefs();if(conditions.includes(k))p.expanded=true;
      if(k==='Ride'&&(!c.Ride || ['Walk','Drive'].includes(c.Ride)))delete p.delegated.Ride;
      if(k==='Reserve'&&!c.Reserve)delete p.delegated.Reserve;
      if(p.scene && !visibleScenes().some(s=>s.id===p.scene)){p.scene=null;p.delegated={};for(const key of services)if(key!=='Ride'||!c.Time)delete c[key];}
      save();
    }
    menu='';paint();
    document.querySelector('[data-menu="'+k+'"]')?.focus({preventScroll:true});
  }
  function wear(id) {
    const p=lookup(id);if(!p)return;
    const what=M.garment(p);
    if(what!=='other')prefs().worn[what==='dress'?'top':what]=id;
    if(what==='bottom' && M.garment(W.current('top',prefs())?.p || {})==='dress') {
      prefs().worn.top=W.row('top').find(r=>M.garment(r.p)!=='dress')?.id || null;
    }
    save();
  }
  function keep(id) {
    const p=lookup(id);if(!p)return false;
    const type=getProduct(id)?'concept':'catalog';
    const record=world.saved.find(x=>x.kind==='product' && x.id===id);
    if(record)record.savedManually=true;
    else world.saved.unshift({kind:'product',id,type,key:'product:'+id,title:p.name,snapshot:type==='catalog'?p:undefined,at:Date.now(),status:'liked',savedManually:true});
    return true;
  }
  // Adding a piece never leaves the page, so several can be picked in a row.
  function tryPiece(id) {
    if(!keep(id))return;
    if(tab()==='discover' && !brandId)prefs().scene=shown || prefs().scene;
    wear(id);menu='';paint();
    toast(M.garment(lookup(id))==='other'?'Saved.':'Added to the fitting room.');
  }
  function tryLook() {
    const list=pieces(scene()).filter(p=>M.garment(p)!=='other' && !reasons(p,true).length);
    if(!list.length)return;
    prefs().scene=shown || prefs().scene;
    for(const p of [...list].reverse()){keep(p.id);wear(p.id);}
    menu='';itemId='';paint();toast('This look is in the fitting room.');
  }
  function keepScene(id) {
    const s=getScene(id);if(!s)return;
    const had=savedScene(id);
    if(had)world.saved=world.saved.filter(x=>x!==had);
    else world.saved.unshift({kind:'scene',id,key:'scene:'+id,title:sceneLabel(branchForScene(id),s),at:Date.now()});
    save();paint();
  }
  function swap(row,step) {
    const list=W.row(row),index=list.findIndex(r=>r.id===W.current(row,prefs())?.id);
    if(list.length<2)return;
    prefs().swiped=true;wear(list[(index+step+list.length)%list.length].id);menu='';itemId='';paint();
  }
  function buy(rows) {
    menu='';showPanel();
    const p=prefs(), dressed=rows.map(r=>W.current(r,p)).filter(Boolean).filter(x=>!x.owned);
    const size=W.sizeFor(p);
    if(!dressed.length)return toast('No new pieces to buy.');
    if(dressed.some(x=>x.type!=='catalog'||!productFor(x.id)?.active))return toast('This selection includes a piece that is unavailable to buy.');
    if(dressed.some(x=>reasons(x.p).length))return toast('Open the dimmed piece to see why it is unavailable.');
    if(!size){setMenu('Size');return toast('Choose a size.');}
    const items=dressed.map(x=>{const o=world.options[x.id] || {}, reservation=o.kind==='reservation' && x.p.reserve_price_cents>0 && x.p.reserve_price_cents<x.p.price_cents;
      return {product:productFor(x.id),quantity:1,kind:reservation?'reservation':'retail',...(reservation?{reservationPlan:o.plan || 'refundable'}:{}),size};});
    try{sessionStorage.setItem('digo-cart-v3',JSON.stringify(items));location.assign('/checkout');}catch{toast('Unable to open checkout.');}
  }
  function startBody(){
    bodyMode=true;menu='';itemId='';activePart='';paint();
  }
  function delegate(k) {
    const p=prefs();
    if(tab()!=='discover'||!p.scene||!services.includes(k)||['Walk','Drive'].includes(p.choices.Ride))return false;
    p.delegated[k]=!p.delegated[k];p.didDelegate=true;menu='';save();paint();return true;
  }
  function toggleVoice() {
    if(recognition){stopVoice();return;}
    const API=window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!API){toast('Use keyboard dictation on this device.');document.querySelector('[name="text"]')?.focus();return;}
    const voice=new API();recognition=voice;voice.lang=L.get();
    voice.onresult=e=>{draft=e.results[0][0].transcript;const node=document.querySelector('[name="text"]');if(node)node.value=draft;};
    voice.onerror=()=>toast('Dictation unavailable. You can type here.');
    voice.onend=()=>{recognition=null;};
    try{voice.start();}catch{recognition=null;toast('Dictation unavailable.');}
  }
  async function describe(text) {
    if(busy || !text.trim())return;
    busy=true;const before={...prefs().measures};
    try {
      const r=await fetch('/api/fit',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:text.trim()})});
      const data=await r.json();
      if(!r.ok) throw Error(r.status===503?'DeepSeek unavailable. Enter measurements above.':'Could not read measurements. Try again.');
      let count=0;
      for(const [k,v] of Object.entries(data.measurements || {})) if(W.fields.includes(k)&&Number.isFinite(v)&&v>0&&v<=350&&prefs().measures[k]===before[k]){prefs().measures[k]=v;count++;}
      if(count){save();if(draft.trim()===text.trim())draft='';}
      toast(count?'Measurements updated.':'No explicit measurements found.');
    } catch(e){toast(e.message || 'Unable to read measurements.');}
    finally{busy=false;if(bodyMode && tab()==='wardrobe')paint();}
  }
  function clearPending() {if(hold)clearTimeout(hold.timer);hold=null;}
  document.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || !e.target.closest('.day-shell'))return;
    blockClick=0;
    const target=e.target.closest('[data-menu],.day-strip,.day-figure-stage,.day-poster');
    if(e.target.closest('.day-layer-add'))return;
    if(!target || e.target.closest('.day-pop,.day-face,.day-nav,.day-detail,.day-rail,.day-arrows'))return;
    const chip=target.dataset.menu, figure=target.closest('.day-figure-stage');
    const browsable=target.matches('.day-poster') && !e.target.closest('button:not(.day-ring),a');
    if(!chip && !figure && !browsable)return;
    clearPending();
    hold={target,id:e.pointerId,x:e.clientX,y:e.clientY,row:target.closest('.day-strip')?.dataset.row,browsable,fired:false};
    if(chip==='Buy'||services.includes(chip)||figure&&!bodyMode){
      hold.timer=setTimeout(()=>{
        if(!hold)return;
        hold.fired=true;blockClick=performance.now()+1100;
        if(chip==='Buy'){menu='Buy';paint();}
        else if(chip)delegate(chip);
        else startBody();
      },600);
    }
  });
  document.addEventListener('pointermove',e=>{
    if(!hold || hold.id!==e.pointerId)return;
    const dx=e.clientX-hold.x,dy=e.clientY-hold.y;
    if(Math.hypot(dx,dy)>9)clearTimeout(hold.timer);
    if(hold.row&&!bodyMode&&!hold.fired && Math.abs(dx)>9)hold.target.style.setProperty('--drag',Math.max(-70,Math.min(70,dx))+'px');
  });
  document.addEventListener('pointerup',e=>{
    if(!hold || hold.id!==e.pointerId)return;
    const h=hold,dx=e.clientX-h.x,dy=e.clientY-h.y; clearPending();h.target.style.removeProperty('--drag');
    if(h.fired){blockClick=performance.now()+450;return;}
    if(h.row&&!bodyMode&&Math.abs(dx)>28&&Math.abs(dx)>Math.abs(dy)){blockClick=performance.now()+450;swap(h.row,-Math.sign(dx));}
    else if(h.browsable && Math.hypot(dx,dy)>10){
      blockClick=performance.now()+450;
      if(Math.abs(dy)>32 && Math.abs(dy)>Math.abs(dx))step(-Math.sign(dy));
    }
  });
  document.addEventListener('pointercancel',()=>{hold?.target.style.removeProperty('--drag');clearPending();});
  document.addEventListener('contextmenu',e=>{if(e.target.closest('.day-ring,.day-strip,.day-figure-stage,[data-menu="Ride"],[data-menu="Reserve"],[data-menu="Buy"]'))e.preventDefault();});
  let lastWheel=0;
  document.addEventListener('wheel',e=>{
    if(menu || itemId || window.DigoSceneMap?.isOpen())return;
    const row=e.target.closest('.day-strip')?.dataset.row;
    if(!row && !e.target.closest('.day-poster') || e.target.closest('.day-rail,.day-detail'))return;
    const amount=row?e.deltaX:e.deltaY;
    if(Math.abs(amount)<2)return;
    e.preventDefault();const now=performance.now(), paused=now-lastWheel>210;lastWheel=now;
    if(paused)row?swap(row,Math.sign(amount)):step(Math.sign(amount));
  },{passive:false});
  document.addEventListener('click',e=>{
    if(!e.target.closest('.day-shell') || e.target.closest('.store-lang'))return;
    if(performance.now()<blockClick && e.detail){e.preventDefault();return;}
    const el=e.target.closest('button,a');const a=el?.dataset.do,k=el?.dataset.menu,id=el?.dataset.id;
    if(k){
      if(k==='Buy'){const top=W.current('top',prefs());buy(top&&M.garment(top.p)==='dress'?['top']:['top','bottom']);}
      else setMenu(k);
      return;
    }
    if(a==='locate')return useDeviceOrigin();
    if(a==='map'){window.DigoSceneMap?.open();return;}
    if(a==='choose')return choose(el.dataset.key,el.dataset.value);
    if(a==='prev'||a==='next')return step(a==='next'?1:-1);
    if(a==='body')return startBody();
    if(a==='done'){stopVoice();bodyMode=false;activePart='';menu='';paint();return;}
    if(a==='face')return document.querySelector('#day-face-file').click();
    if(a==='voice')return toggleVoice();
    if(a==='try')return tryPiece(id);
    if(a==='swap')return swap(el.dataset.row,Number(el.dataset.step));
    if(a==='result-scene'){
      if(!visibleScenes().some(s=>s.id===id))return toast('This scene is outside the current conditions.');
      return mapChoice(id);
    }
    if(a==='back')return navigate('/');
    if(a==='brand-cat'){brandCat=brandCat===el.dataset.value?'':el.dataset.value;itemId='';paint();return;}
    if(a==='try-look')return tryLook();
    if(a==='keep-scene')return keepScene(id);
    if(a==='layer-pick')return tryPiece(id);
    if(a==='wear-owned'){wear(id);return navigate('/wardrobe');}
    if(a==='handoff'){menu='Booking';showPanel();return;}
    if(a==='register'){menu='Register';showPanel();return;}
    if(a==='buy-one')return buy([el.dataset.row]);
    if(a==='size'){prefs().size=el.dataset.value;save();menu='';paint();return;}
    if(a==='unit'){prefs().unit=prefs().unit==='in'?'cm':'in';save();paint();return;}
    if(a==='clear-measure'){delete prefs().measures[menu];save();menu='';paint();return;}
    if(a==='remove'){
      const r=world.saved.find(x=>x.id===id);if(r){if(r.orderIds?.length||r.testOrderIds?.length)r.savedManually=false;else world.saved=world.saved.filter(x=>x!==r);}
      save();itemId='';paint();return;
    }
    if(['item','closet-item'].includes(a)) {
      if(a==='closet-item')wear(id);
      itemId=itemId===id?'':id;menu='';paint();return;
    }
    if(a==='close'||(!e.target.closest('.day-detail,.day-pop')&&!e.target.closest('a')&&(menu||itemId))){
      itemId='';menu='';paint();
    }
  });
  document.addEventListener('input',e=>{
    if(e.target.closest('[data-form="describe"]'))draft=e.target.value;
  });
  document.addEventListener('change',e=>{if(e.target.id==='day-face-file')W.upload(e.target.files?.[0]);});
  document.addEventListener('submit',async e=>{
    const kind=e.target.dataset.form;if(!kind)return;
    e.preventDefault();const data=new FormData(e.target);
    if(kind==='describe')return describe(String(data.get('text')));
    if(kind==='measure'){
      const val=Number(data.get('value'))*(prefs().unit==='in'?2.54:1);
      if(!(val>0&&val<=350))return;
      prefs().measures[menu]=Math.round(val*10)/10;save();menu='';paint();
    } else if(kind==='handoff'){
      const h=Object.fromEntries(['venue','time','date','people','url'].map(k=>[k,String(data.get(k) || '').trim()]));
      if(h.url && !/^https:\/\//i.test(h.url))return toast('Use an HTTPS booking link.');
      prefs().handoff=h;
      if(activeDay()){activeDay().handoff={...h};if(h.date)activeDay().date=h.date;}
      save();menu='Reserve';paint();
    } else if(kind==='own'){
      const title=String(data.get('name')).trim();if(!title)return;
      const record={id:newId(),name:title,type:'own',category:String(data.get('slot')),at:Date.now()};
      const file=data.get('photo');
      if(file?.size) {
        const url=URL.createObjectURL(file);
        try {
          const image=new Image();image.src=url;await image.decode();
          const canvas=document.createElement('canvas'),scale=Math.min(1,500/Math.max(image.width,image.height));
          canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
          canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);record.localPhoto=canvas.toDataURL('image/webp',.84);
        } catch {return toast('Could not open this image.');} finally{URL.revokeObjectURL(url);}
      }
      world.owned.push(record);wear(record.id);menu='';paint();
    }
  });
  document.addEventListener('keydown',e=>{
    if(!document.querySelector('.day-shell') || window.DigoSceneMap?.isOpen() || document.querySelector('#overlay-root')?.innerHTML)return;
    if(e.key==='Escape'){if(menu||itemId){menu='';itemId='';paint();}else if(bodyMode){bodyMode=false;stopVoice();paint();}return;}
    if(e.target.closest('input,select,textarea'))return;
    const k=e.target.dataset.menu;
    if(services.includes(k)&&e.shiftKey&&e.key==='Enter'){e.preventDefault();delegate(k);return;}
    if(k==='Buy'&&e.key==='ArrowDown'){e.preventDefault();setMenu('Buy');return;}
    if(menu)return;
    const row=e.target.closest('.day-strip')?.dataset.row;
    if(row&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();swap(row,e.key==='ArrowLeft'?-1:1);document.querySelector('.day-strip.'+row)?.focus();}
    if(tab()==='discover'&&!brandId&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();step(e.key==='ArrowUp'?-1:1);}
  });
  function changeLanguage() {
    document.documentElement.lang=L.get();
    document.title=tr('DIGO — A life that feels like you');
    const skip=document.querySelector('.skip');
    if(skip) skip.textContent=tr('Skip to content');
    if(!document.querySelector('.day-shell')) { renderLegacy(); return; }
    const fields=[...document.querySelectorAll('.day-pop input,.day-pop select')];
    const focused=document.activeElement?.matches('[data-store-language]');
    stopVoice();
    paint();
    const replacements=document.querySelectorAll('.day-pop input,.day-pop select');
    fields.forEach((field,i)=>{
      const next=replacements[i];
      if(!next || field.name!==next.name || field.type!==next.type)return;
      if(field.type==='file')next.replaceWith(field);else next.value=field.value;
    });
    if(focused)document.querySelector('[data-store-language]')?.focus({preventScroll:true});
  }
  function renderLegacy() { if (typeof window.render==='function') window.render(false); }
  window.addEventListener('digo-language',changeLanguage);
  document.addEventListener('change',e=>{if(e.target.matches('[data-store-language]'))L.set(e.target.value);});
  document.addEventListener('scroll',position,true);
  window.addEventListener('resize',position);
  return {render,mapChoice,visibleScenes,getScene,mapBranches,markMapUsed(){
    clearPending();
    if(prefs().usedMap)return;
    prefs().usedMap=true;save();
    document.querySelector('.day-ring')?.classList.remove('map-teach');
    document.querySelector('.day-map-hint')?.remove();
  },showItem(id){if(document.querySelector('.day-shell')&&lookup(id)){itemId=id;menu='';paint();return true;}return false;}};
})();
