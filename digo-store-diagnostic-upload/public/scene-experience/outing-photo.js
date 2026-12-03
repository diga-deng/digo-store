// Upgrade the scene illustration only when Commons supplies both a photo and reusable credits.
const DayOutingPhoto=(()=>{
  const photos=new Map();
  function plain(value){
    const template=document.createElement('template');
    template.innerHTML=value || '';
    return template.content.textContent.trim().replace(/\s+/g,' ');
  }
  async function metadata(file){
    const url=new URL('https://commons.wikimedia.org/w/api.php');
    url.search=new URLSearchParams({action:'query',format:'json',formatversion:'2',origin:'*',prop:'imageinfo',
      titles:'File:'+file,iiprop:'url|extmetadata',iiurlwidth:'1280',iiextmetadatafilter:'Artist|Attribution|LicenseShortName|LicenseUrl'});
    const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4500)});
    if(!response.ok)return null;
    const info=(await response.json()).query?.pages?.[0]?.imageinfo?.[0], m=info?.extmetadata;
    const author=plain(m?.Attribution?.value || m?.Artist?.value),license=plain(m?.LicenseShortName?.value);
    if(!info?.thumburl || new URL(info.thumburl).hostname!=='upload.wikimedia.org' || !/^https:/.test(info.thumburl))return null;
    if(!/^(?:Public domain|CC0|CC BY(?:-SA)? [\d.]+)$/i.test(license) || (!author && /^CC BY/i.test(license)))return null;
    return {src:info.thumburl,author,license,file:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file),
      terms:/^https?:\/\/creativecommons\.org\//i.test(m?.LicenseUrl?.value || '')?m.LicenseUrl.value:null};
  }
  async function show(place){
    if(!place.photo)return;
    if(!photos.has(place.photo))photos.set(place.photo,metadata(place.photo).catch(()=>null));
    const data=await photos.get(place.photo);
    if(!data)return;
    const picture=new Image();picture.src=data.src;
    try{await picture.decode();}catch{return;}
    const caption=document.querySelector('[data-outing]'),background=document.querySelector('.day-backdrop');
    if(caption?.dataset.outing!==place.id || !background)return;
    const credit=caption.querySelector('[data-outing-credit]'),file=document.createElement('a');
    file.href=data.file;file.target='_blank';file.rel='noopener';file.textContent=data.author || 'Wikimedia Commons';
    const license=document.createElement(data.terms?'a':'span');license.textContent=data.license;
    if(data.terms){license.href=data.terms;license.target='_blank';license.rel='noopener';}
    credit.replaceChildren(file,' · ',license);background.src=data.src;background.style.objectPosition='50% 50%';
  }
  return {show};
})();
