import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";

export type Point = { lat: number; lon: number };
type Candidate = Point & { kind: string; name: string; nameZh: string; article: string; photo: string };
type Matrix = {
  code: string;
  durations: (number | null)[][];
  sources: {distance: number}[];
  destinations: {distance: number}[];
};
let records: Candidate[] | undefined;

function index() {
  if (records) return records;
  const read = (file: string) => gunzipSync(readFileSync(join(process.cwd(), "lib", file))).toString("utf8").trimEnd().split("\n");
  const towns = read("cities15000.tsv.gz").map(line => {
    const [name,lat,lon] = line.split("\t");
    return {kind:"town",name,nameZh:"",lat:+lat,lon:+lon,article:"",photo:""};
  });
  records = towns.concat(read("outing-places.tsv.gz").map(line => {
    const [kind,name,article,lat,lon,photo,nameZh] = line.split("\t");
    return {kind,name,nameZh:nameZh || "",article,lat:+lat,lon:+lon,photo:photo || ""};
  }));
  return records;
}

function km(a: Point, b: Point) {
  const lon = ((a.lon-b.lon+540)%360)-180;
  return 111.2*Math.hypot(a.lat-b.lat,lon*Math.cos((a.lat+b.lat)*Math.PI/360));
}
export function nearestTown(origin: Point) {
  let nearest = "", best = Infinity;
  for (const p of index()) {
    if (p.kind !== "town") continue;
    const d = km(p,origin);
    if (d < best) { best=d; nearest=p.name; }
  }
  return best <= 35 ? nearest : "";
}
function candidates(origin: Point, walk: boolean, budget: number) {
  // Prefilter geographically, then use road routes for the actual time comparison.
  const radius = Math.min(walk ? 18 : 240, budget*(walk ? .05 : .75));
  const nearby = index().map(p => ({p,d:km(origin,p)})).filter(x => x.d<=radius).sort((a,b)=>a.d-b.d);
  const byKind = new Map<string,Candidate[]>();
  for (const {p} of nearby) {
    const group = byKind.get(p.kind) || [];
    if (group.length>=5 || group.some(other=>other.name===p.name && km(other,p)<4)) continue;
    group.push(p); byKind.set(p.kind,group);
  }
  return Array.from(byKind.values()).flat();
}

export async function nearbyOutings(origin: Point, mode: string, budget: number) {
  if (mode === "Transit") return {status:"transit",outings:[]};
  const walk = mode === "Walk";
  const points = candidates(origin,walk,budget);
  if (!points.length) return {status:"empty",outings:[]};
  const coordinates = [origin,...points].map(p=>p.lon+","+p.lat).join(";");
  const path = "/table/v1/"+(walk?"walking":"driving")+"/"+coordinates+"?generate_hints=false";
  const backends = [walk?"https://routing.openstreetmap.de/routed-foot":"https://routing.openstreetmap.de/routed-car"];
  if (!walk) backends.push("https://router.project-osrm.org");
  for (const backend of backends) {
    try {
      const res=await fetch(backend+path,{next:{revalidate:3600},signal:AbortSignal.timeout(6000)});
      if (!res.ok) continue;
      const m:Matrix=await res.json();
      if (m.code!=="Ok" || !m.durations?.[0]) continue;
      function leg(from:number,to:number) {
        const seconds=m.durations[from]?.[to];
        const start=m.sources?.[from]?.distance, end=m.destinations?.[to]?.distance;
        if (typeof seconds!=="number" || seconds<0 || !Number.isFinite(start+end) || Math.max(start,end)>850) return null;
        return Math.ceil(seconds/60 + (start+end)/75);
      }
      const outings=points.flatMap((p,i)=>{
        const out=leg(0,i+1),back=leg(i+1,0);
        if(out===null || back===null) return [];
        const id="outing-"+createHash("sha256").update([p.kind,p.name,p.lat,p.lon].join("|")).digest("hex").slice(0,16);
        return [{...p,id,out,back}];
      }).sort((a,b)=>(a.out+a.back)-(b.out+b.back));
      return {status:outings.length?"ready":"empty",outings};
    } catch { /* Try the next router for this transport mode. */ }
  }
  return {status:"unavailable",outings:[]};
}
