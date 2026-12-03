/* Editorial visit lengths describe these scene ideas. They are not venue opening hours. */
const DigoDays = (() => {
  const visits = {
    meeting:['Work',60], commute:['Work',30], atelier:['Work',120],
    morning:['Rest',30], dog:['Fun',30], gallery:['Fun',60],
    'a-quiet-living-room':['Rest',60], 'a-corner-to-play':['Fun',30], 'architecture-lounge':['Rest',60],
    date:['Date',60], wedding:['Fun',240], club:['Fun',120], dinner:['Fun',90], 'a-table-for-the-evening':['Fun',60],
    coast:['Fun',120], 'outdoor-powder':['Fun',240], cycle:['Fun',60], studio:['Rest',60],
    'outdoor-dawn':['Fun',120], 'alpine-ridge':['Fun',240], 'outdoor-ridgewalk':['Fun',360], 'alpine-snow':['Fun',360],
    'old-town':['Fun',90], island:['Rest',120], amalfi:['Date',120], 'snow-town':['Fun',90],
    'architecture-canoas':['Fun',90], 'architecture-glass':['Fun',90], 'architecture-terrace':['Rest',60], 'architecture-courtyard':['Rest',60]
  };
  const company = {date:['Partner'], 'a-corner-to-play':['Family'], dinner:['Friends','Partner','Family'], wedding:['Friends','Partner','Family']};
  const outings = {
    gallery:{title:'Spend an hour with art',template:'gallery',visit:60},
    museum:{title:'Explore a museum',template:'gallery',visit:60},
    park:{title:'Take a walk in the park',template:'dog',visit:35},
    waterfront:{title:'Walk along the water',template:'coast',visit:45},
    market:{title:'Wander through a market',template:'old-town',visit:40},
    landmark:{title:'Explore a local landmark',template:'architecture-courtyard',visit:45},
    town:{title:'Explore the town on foot',template:'old-town',visit:30}
  };
  function outingScene(place, getTemplate) {
    const kind=outings[place?.kind];
    const template=kind && getTemplate(kind.template);
    if (!template || !place.name || !/^outing-[a-z0-9]+$/.test(place.id) || !Number.isFinite(place.lat) || !Number.isFinite(place.lon)) return null;
    return {id:place.id,title:place.name,image:template.image,position:template.position,items:template.items,
      address:place.lat+','+place.lon,outing:place,visit:kind.visit,activity:kind.title};
  }
  function variedOutings(scenes) {
    const groups=new Map();
    for(const s of scenes){
      if(!groups.has(s.outing.kind))groups.set(s.outing.kind,[]);
      groups.get(s.outing.kind).push(s);
    }
    const lanes=[...groups.values()].sort((a,b)=>Number(a[0].outing.kind==='town')-Number(b[0].outing.kind==='town'));
    const result=[];
    for(let i=0;lanes.some(lane=>i<lane.length);i++)for(const lane of lanes)if(lane[i])result.push(lane[i]);
    return result;
  }
  const minutes = v => v === 'Day' ? 1440 : (/^[1246]h$/.test(v) ? Number(v[0]) * 60 : Infinity);
  const today = () => {
    const d = new Date();
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  function sceneReasons(scene, choices) {
    const length = scene.visit ?? visits[scene.id]?.[1] ?? 0;
    const why = [], trip=scene.outing;
    if (choices.Time) {
      if(trip && ![trip.out,trip.back].every(n=>Number.isFinite(n) && n>=0)) why.push('Route unavailable');
      else {
        const travel=trip?trip.out+trip.back:0;
        if (travel+length>minutes(choices.Time)) why.push(length+' min planned visit'+(travel?' + '+travel+' min travel':''));
      }
    }
    if (choices.With && company[scene.id] && !company[scene.id].includes(choices.With)) why.push('Planned for ' + company[scene.id].join(' / '));
    if (choices.Budget && Number.isFinite(scene.costUSD) && scene.costUSD > Number(choices.Budget)) why.push('Visit exceeds $' + choices.Budget);
    return why;
  }
  function garment(p) {
    const kind = [p.garmentType,p.category,p.name].filter(Boolean).join(' ').toLowerCase();
    if (/trouser|bottom|jeans|pants\b|skirt|shorts|leggings|下装|裤|裙子/.test(kind)) return 'bottom';
    if (/dress|jumpsuit|连衣裙/.test(kind)) return 'dress';
    if (/wear|clothing|top\b|shirt|knit|coat|hood|sweater|shell|blouse|jacket|cardigan|anorak|tee\b|vest|上衣/.test(kind)) return 'top';
    return 'other';
  }
  function matchingSizes(chart, measures) {
    if (!Array.isArray(chart) || !chart.length) return null;
    const relevant = chart.filter(row => row.size && Object.keys(measures).some(key => Array.isArray(row[key])));
    if (!relevant.length) return null;
    return relevant.filter(row => Object.entries(measures).every(([key,value]) => !Array.isArray(row[key]) || value >= row[key][0] && value <= row[key][1])).map(row => row.size);
  }
  function pieceReasons(p, {date, measures = {}, size, weather, choices = {}, owned = false, budget = false}) {
    const why = [];
    if (!owned && date && /^\d{4}-\d{2}-\d{2}/.test(p.arrivalDate || '') && p.arrivalDate.slice(0,10) > date) why.push('Arrives ' + p.arrivalDate.slice(0,10));
    const matches = matchingSizes(p.sizeChart, measures);
    if (matches && !matches.length) why.push('Outside the measured size chart');
    else if (size && Array.isArray(p.availableSizes) && !p.availableSizes.includes(size)) why.push('Size ' + size + ' unavailable');
    if (weather?.wet && Number(measures.Leg) > 0 && p.inseamCm > measures.Leg && garment(p) === 'bottom') why.push('Hem extends past your inseam in wet weather');
    const usd = (p.currency || 'USD').toUpperCase() === 'USD' ? (Number.isFinite(p.price_cents) ? p.price_cents / 100 : p.price) : null;
    if (budget && choices.Budget && Number.isFinite(usd) && usd > Number(choices.Budget)) why.push('Price exceeds $' + choices.Budget);
    return why;
  }
  function publicName(p) {
    let name = String(p?.name || p?.title || 'Piece');
    for (const brand of [p?.brand,'Loro Piana','Arc’teryx',"Arc'teryx",'Ferm Living','Zara Home','Zara'].filter(Boolean)) name = name.replaceAll(brand,'').replaceAll(brand.toUpperCase(),'');
    return name.trim() || 'Piece';
  }
  return {visits, outings, outingScene, variedOutings, minutes, today, sceneReasons, pieceReasons, garment, matchingSizes, publicName};
})();
if (typeof module !== 'undefined') module.exports = DigoDays;
