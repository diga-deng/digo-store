import { NextResponse } from "next/server";
import { nearbyOutings, nearestTown } from "@/lib/nearby-outings";

export const dynamic = "force-dynamic";
export const maxDuration = 30;


async function json(url: URL, seconds = 5) {
  const response = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(seconds * 1000) });
  if (!response.ok) throw Error("Context unavailable");
  return response.json();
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
  const valid=(lat:string|null,lon:string|null)=>lat!==null && lon!==null && lat.trim()!=="" && lon.trim()!=="" && Number.isFinite(+lat) && Number.isFinite(+lon) && Math.abs(+lat)<=90 && Math.abs(+lon)<=180;
  const deviceLat=query.get("lat"),deviceLon=query.get("lon");
  const device=valid(deviceLat,deviceLon);
  const origin=device?{lat:+Number(deviceLat).toFixed(3),lon:+Number(deviceLon).toFixed(3)}:valid(rawLat,rawLon)?{lat:+Number(rawLat).toFixed(3),lon:+Number(rawLon).toFixed(3)}:null;
  const headers={"Cache-Control":"private, no-store"};
  if (!origin) return NextResponse.json({places:[],weather:null,outings:[],status:"no-origin",origin:null},{headers});
  const label=device?nearestTown(origin):name || nearestTown(origin);
  const date=query.get("date"), mode=query.get("mode") || "Drive";
  const budget=Number(query.get("window"));
  const [routes,weather]=await Promise.all([
    query.get("nearby")==="1"?nearbyOutings(origin,mode,[60,120,240,360,1440].includes(budget)?budget:120).catch(()=>({outings:[],status:"unavailable"})):Promise.resolve({outings:[],status:"idle"}),
    forecast(origin.lat,origin.lon,date && /^\d{4}-\d{2}-\d{2}$/.test(date)?date:null).catch(()=>null)
  ]);
  return NextResponse.json({places:[{...origin,name:label,minutes:0}],origin:{name:label,device},weather,...routes},{headers});
}
