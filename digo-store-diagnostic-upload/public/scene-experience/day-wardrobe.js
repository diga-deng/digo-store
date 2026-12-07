const DayWardrobe = (() => {
  const tr=StoreLanguage.t;
  const fields = ['Height','Shoulder','Chest','Waist','Hip','Leg'];
  const faceKey = 'digo-fitting-face-v1';
  function photo() {
    try { const value = JSON.parse(localStorage.getItem(faceKey)); return /^data:image\/(jpeg|png|webp);base64,/.test(value) ? value : ''; } catch { return ''; }
  }
  function records() {
    const purchased = record => record.status === 'owned' || record.orderIds?.some(id => world.orders?.[id]?.items?.some(line => line.id === record.id && line.kind === 'retail'));
    const selected = world.saved.filter(x => x.kind === 'product' && x.savedManually !== false);
    const owned = [...world.owned.map(x => ({...x,type:'own'})),...world.saved.filter(x => x.kind === 'product' && purchased(x))];
    const seen = new Set();
    return [...selected,...owned].filter(x => {
      if (!x.id || seen.has(x.id)) return false;
      seen.add(x.id); return true;
    }).map(x => {
      const p = x.type === 'own' ? x : x.type === 'concept' ? getProduct(x.id) : productFor(x.id) || x.snapshot;
      return {id:x.id, p:p || {id:x.id,name:x.title}, owned:x.type === 'own' || purchased(x), type:x.type};
    });
  }
  function row(which) {
    return records().filter(r => {
      const slot = DigoDays.garment(r.p);
      return slot === which || which === 'top' && slot === 'dress';
    });
  }
  function current(which, prefs) {
    const list = row(which);
    if (prefs.worn?.[which] === null) return undefined;
    return list.find(x => x.id === prefs.worn?.[which]) || list[0];
  }
  function art(p, alt = '') {
    const image = /^data:image\/(jpeg|png|webp);base64,/.test(p?.localPhoto || "") ? p.localPhoto : safeImage(p?.image || p?.image_url);
    if (image) return '<img class="reference-product-photo" draggable="false" src="'+esc(image)+'" alt="'+esc(alt)+'">';
    if (Number.isInteger(p?.tile)) return '<span class="day-sprite" style="background-position:'+((p.tile%3)*50)+'% '+(Math.floor(p.tile/3)*100)+'%" role="img" aria-label="'+esc(alt)+'"></span>';
    return '<span class="day-missing" role="img" aria-label="'+esc(alt || tr('Photo unavailable'))+'">'+icon('shirt')+'</span>';
  }
  function sizeFor(prefs) {
    if (prefs.size) return prefs.size;
    const items = ['top','bottom'].map(which => current(which,prefs)).filter(Boolean);
    const charts = items.map(x => DigoDays.matchingSizes(x.p.sizeChart,prefs.measures || {})).filter(Boolean);
    return charts.length ? charts[0].find(size => charts.every(list => list.includes(size))) || '' : '';
  }
  function figure(prefs, active) {
    const m = prefs.measures || {}, part = (value,base) => Math.max(.75,Math.min(1.3,(value || base)/base));
    const chest=31*part(m.Chest,92), waist=23*part(m.Waist,74), hip=33*part(m.Hip,98), shoulder=39*part(m.Shoulder,42);
    const leg=280-115*part(m.Leg,78);
    const outline = 'M89 11 Q100 16 111 11 L113 22 Q'+(100+shoulder)+' 25 '+(105+shoulder)+' 38 L154 127 Q153 135 148 133 L'+(103+chest)+' 69 Q'+(100+waist)+' 96 '+(100+waist)+' 103 Q'+(100+hip)+' 117 '+(100+hip)+' 135 Q130 165 125 193 Q129 217 118 255 L118 267 Q129 276 127 280 Q120 284 107 280 L105 265 Q106 229 102 207 L101 '+leg+' Q97 200 97 217 L95 266 L93 279 Q81 285 72 279 Q72 275 82 267 L82 255 Q72 217 76 193 Q70 167 67 139 L'+(100-hip)+' 135 Q'+(100-hip)+' 117 '+(100-waist)+' 103 Q'+(100-waist)+' 96 '+(97-chest)+' 69 L52 133 Q47 135 46 127 L'+(95-shoulder)+' 38 Q'+(100-shoulder)+' 25 87 22Z';
    const lines={Height:[40,12,40,278],Shoulder:[100-shoulder,33,100+shoulder,33],Chest:[100-chest,62,100+chest,62],Waist:[100-waist,103,100+waist,103],Hip:[100-hip,132,100+hip,132],Leg:[101,leg,94,275]};
    const line=lines[active];
    return '<svg class="day-figure" viewBox="0 0 200 290" preserveAspectRatio="none" role="img" aria-label="'+tr('Body form')+'"><defs><linearGradient id="figureGlass"><stop stop-color="#fff" stop-opacity=".32"/><stop offset=".45" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity=".28"/></linearGradient></defs><path d="'+outline+'" fill="url(#figureGlass)" stroke="#ffffff85" stroke-width="1"/>'+(line?'<path class="measure-line" d="M'+line[0]+' '+line[1]+'L'+line[2]+' '+line[3]+'" stroke="white" stroke-width="2" stroke-dasharray="3 2"/>':'')+'</svg>';
  }
  function strip(which, prefs, facts) {
    const list=row(which), item=current(which,prefs);
    const index=list.findIndex(x=>x.id===item?.id);
    function piece(r,offset) {
      const why = DigoDays.pieceReasons(r.p,{...facts,owned:r.owned});
      return '<button type="button" class="day-garment '+(why.length?'is-dim ':'')+(offset?'peer peer-'+Math.abs(offset):'worn')+'" style="--offset:'+offset+'" data-do="'+(offset?'swap':'item')+'" data-row="'+which+'" data-id="'+esc(r.id)+'" data-step="'+offset+'" aria-label="'+esc((StoreLanguage.get()==='zh-CN'?(offset?'试穿':'查看'):(offset?'Try ':'View '))+(r.type==='own'?DigoDays.publicName(r.p):StoreLanguage.product(DigoDays.publicName(r.p))))+'">'+art(r.p)+'</button>';
    }
    const neighbors = [];
    if (list.length>1) for (const offset of [-2,-1,1,2]) {
      if (Math.abs(offset) >= list.length) continue;
      neighbors.push(piece(list[(index+offset+list.length)%list.length],offset));
    }
    return '<div class="day-strip '+which+(item && DigoDays.garment(item.p)==='dress'?' full-length':'')+'" data-row="'+which+'" tabindex="0" role="group" aria-label="'+tr(which==='top'?'Tops':'Bottoms')+'">'+neighbors.join('')+(item?piece(item,0):'<button type="button" class="day-layer-add glass" data-menu="'+(which==='top'?'AddTop':'AddBottom')+'" aria-label="'+tr(which==='top'?'Add a top':'Add a bottom')+'">'+icon('plus')+'</button>')+'</div>';
  }
  function face() {
    const src=photo();
    return '<button class="day-face glass" data-do="face" aria-label="'+tr('Your face')+'">'+(src?'<img src="'+src+'" alt="'+tr('Your face')+'">':icon('user'))+'</button><input id="day-face-file" type="file" accept="image/*" hidden>';
  }
  async function upload(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const url=URL.createObjectURL(file);
    try {
      const img=new Image(); img.src=url; await img.decode();
      const side=Math.min(img.naturalWidth,img.naturalHeight), canvas=document.createElement('canvas');
      canvas.width=canvas.height=240;
      canvas.getContext('2d').drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)*.3,side,side,0,0,240,240);
      localStorage.setItem(faceKey,JSON.stringify(canvas.toDataURL('image/jpeg',.86)));
      document.querySelector('.day-face').innerHTML='<img src="'+photo()+'" alt="'+tr('Your face')+'">';
    } catch { toast('Could not keep this photo on your device.'); } finally { URL.revokeObjectURL(url); }
  }
  function page(prefs, facts, shaping, active, draft) {
    const dress=DigoDays.garment(current('top',prefs)?.p || {})==='dress';
    const size=sizeFor(prefs);
    const outfit = shaping ? '' : strip('top',prefs,facts)+(dress?'':strip('bottom',prefs,facts));
    return '<section class="day-room '+(shaping?'shaping':'')+'" aria-label="'+tr(shaping?'Body measurements':'Fitting room')+'"><div class="day-figure-stage" data-do="figure">'+face()+figure(prefs,shaping?active:null)+outfit+(prefs.swiped || shaping || row('top').length<2?'':'<span class="swipe-shadow" aria-hidden="true"></span>')+'</div>'+
      (shaping ? '<form class="day-description glass" data-form="describe"><input maxlength="600" name="text" aria-label="'+tr('Describe yourself')+'" placeholder="'+tr('Describe yourself')+'" value="'+esc(draft)+'"><button type="button" data-do="voice" aria-label="'+tr('Dictate measurements')+'">'+icon('mic')+'</button><button aria-label="'+tr('Apply description')+'">'+icon('arrow')+'</button></form>' :
      '<div class="day-buy"><button class="glass selected" data-menu="Size" aria-label="'+tr('Size')+'">'+esc(size || tr('Size'))+'</button><button class="glass" data-menu="Buy" aria-label="'+tr('Buy, hold for one piece')+'">'+tr('Buy')+'</button></div>')+'</section>';
  }
  return {fields,records,row,current,art,sizeFor,page,upload,faceButton:face};
})();
