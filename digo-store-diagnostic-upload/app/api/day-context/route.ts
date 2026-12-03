import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
type City = { name: string; lat: number; lon: number; minutes: number };

async function json(url: URL, seconds = 5) {
  const response = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(seconds * 1000) });
  if (!response.ok) throw Error("Context unavailable");
  return response.json();
}

async function nearby(origin: City, mode: string): Promise<City[]> {
  const q = new URL("https://overpass-api.de/api/interpreter");
  q.searchParams.set("data", `[out:json][timeout:4];node(around:80000,${origin.lat},${origin.lon})["place"~"^(city|town)$"]["name"];out body 100;`);
  const data = await json(q, 7);
  const seen = new Set([origin.name.toLowerCase()]);
  const candidates: City[] = (data.elements || []).map((n: { tags: Record<string,string>; lat: number; lon: number }) => ({
    name:n.tags["name:en"] || n.tags.name, lat:n.lat, lon:n.lon, minutes:0
  })).sort((a: City,b: City) => distance(a,origin) - distance(b,origin)).filter((c: City) => {
    const key = c.name.toLowerCase();
    if (seen.has(key) || !Number.isFinite(c.lat) || !Number.isFinite(c.lon)) return false;
    seen.add(key);
    return true;
  }).slice(0,12);
  if (!candidates.length || mode === "Transit") return [];
  const points = [origin,...candidates].map(c => c.lon + "," + c.lat).join(";");
  const walking = mode === "Walk";
  const matrix = await json(new URL(`https://routing.openstreetmap.de/routed-${walking ? "foot" : "car"}/table/v1/${walking ? "walking" : "driving"}/${points}?sources=0`));
  const seconds = matrix.durations?.[0];
  return candidates.map((c,i) => ({...c, minutes:typeof seconds?.[i+1] === "number" ? Math.ceil(seconds[i+1] / 60) : Infinity})).filter(c => Number.isFinite(c.minutes)).sort((a,b) => a.minutes - b.minutes);
}
function distance(a: City,b: City) {
  return (a.lat-b.lat)**2 + ((a.lon-b.lon)*Math.cos(b.lat*Math.PI/180))**2;
}
async function forecast(lat: number, lon: number, date: string | null) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(lat)); url.searchParams.set("longitude",String(lon));
  url.searchParams.set("timezone","auto");
  if (date) {
    url.searchParams.set("daily","temperature_2m_max,weather_code");
    url.searchParams.set("start_date",date); url.searchParams.set("end_date",date);
  } else url.searchParams.set("current","temperature_2m,weather_code");
  const d = await json(url);
  const degrees = date ? d.daily?.temperature_2m_max?.[0] : d.current?.temperature_2m;
  const code = date ? d.daily?.weather_code?.[0] : d.current?.weather_code;
  if (typeof degrees !== "number" || typeof code !== "number") return null;
  const condition = code < 2 ? "Clear" : code < 4 ? "Cloud" : code < 50 ? "Fog" : code < 70 ? "Rain" : code < 80 ? "Snow" : code < 85 ? "Rain" : code < 90 ? "Snow" : "Storm";
  return {degrees:Math.round(degrees),condition,wet:["Rain","Snow","Storm"].includes(condition)};
}
export async function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const city = req.headers.get("x-vercel-ip-city");
  const rawLat = req.headers.get("x-vercel-ip-latitude"), rawLon = req.headers.get("x-vercel-ip-longitude");
  let name = city || "";
  try { name = decodeURIComponent(name); } catch {}
  const haveOrigin = Boolean(name && rawLat && rawLon && Number.isFinite(+rawLat) && Number.isFinite(+rawLon));
  const origin = haveOrigin ? {name,lat:Number(rawLat),lon:Number(rawLon),minutes:0} : null;
  const date = query.get("date"), mode = query.get("mode") || "Drive";
  const datesafe = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
  const headers = {"Cache-Control":"private, no-store"};
  if (!origin) return NextResponse.json({places:[],weather:null}, {headers});
  const others = query.get("nearby") === "1" ? await nearby(origin,mode).catch(() => []) : [];
  let target = origin;
  const lat = query.get("lat"), lon = query.get("lon");
  if (lat && lon && Number.isFinite(+lat) && Number.isFinite(+lon) && Math.abs(+lat)<=90 && Math.abs(+lon)<=180) target = {...origin,lat:+lat,lon:+lon};
  const weather = await forecast(target.lat,target.lon,datesafe).catch(() => null);
  return NextResponse.json({places:[origin,...others],weather}, {headers});
}
