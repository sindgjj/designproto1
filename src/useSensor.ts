import {useEffect,useRef,useState} from "react"
import {createClient} from "@supabase/supabase-js"
import {parseReading} from "./sensor"
interface Port {readable:ReadableStream<Uint8Array>|null;open(o:{baudRate:number}):Promise<void>;close():Promise<void>}
interface SerialNav extends Navigator{serial?:{requestPort():Promise<Port>}}
const url=import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/rest\/v1\/?.*$/,"").replace(/\/$/,"")
const key=import.meta.env.VITE_SUPABASE_ANON_KEY
const db=url&&key?createClient(url,key):null
export function useSensor(){
 const [reading,setReading]=useState<{value:number;at:number;source:"USB"|"Supabase"}|null>(null)
 const [usb,setUsb]=useState(false),[notice,setNotice]=useState("")
 const [now,setNow]=useState(Date.now());const port=useRef<Port|null>(null),reader=useRef<ReadableStreamDefaultReader<Uint8Array>|null>(null),busy=useRef(false),mounted=useRef(true)
 const usbActive=useRef(false)
 useEffect(()=>{mounted.current=true;const t=window.setInterval(()=>setNow(Date.now()),500);return()=>{mounted.current=false;clearInterval(t);void reader.current?.cancel().catch(()=>{});}},[])
 useEffect(()=>{if(!db)return;let active=true;function accept(row:{value?:unknown;created_at?:string}){if(!active||usbActive.current)return;const v=parseReading(row.value);const at=Date.parse(row.created_at??"");if(v===null||!Number.isFinite(at)||Date.now()-at>15000||at>Date.now()+10000)return;setReading(prev=>prev?.source==="Supabase"&&prev.at>at?prev:{value:v,at,source:"Supabase"})}
 void db.from("readings").select("value,created_at").order("created_at",{ascending:false}).limit(1).maybeSingle().then(({data})=>{if(data)accept(data)})
 const ch=db.channel("meditation-readings-live").on("postgres_changes",{event:"INSERT",schema:"public",table:"readings"},p=>accept(p.new)).subscribe();return()=>{active=false;void db.removeChannel(ch)}
 },[])
 async function connect(){if(busy.current)return;const serial=(navigator as SerialNav).serial;if(!serial){setNotice("이 브라우저는 USB 연결을 지원하지 않습니다. Mac에서 upload.py를 실행하세요.");return}busy.current=true;let p:Port|null=null;let r:ReadableStreamDefaultReader<Uint8Array>|null=null
 try{p=await serial.requestPort();await p.open({baudRate:9600});port.current=p;usbActive.current=true;if(!mounted.current)return;setUsb(true);setNotice("");if(!p.readable)throw Error("센서 입력을 열 수 없습니다.");r=p.readable.getReader();reader.current=r;let buffer="";const decoder=new TextDecoder();while(mounted.current){const {done,value}=await r.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const lines=buffer.split(/\r?\n/);buffer=lines.pop()??"";if(buffer.length>4096)buffer="";for(const line of lines){const n=parseReading(line);if(n!==null)setReading({value:n,at:Date.now(),source:"USB"})}}}catch(e){if(mounted.current)setNotice(e instanceof Error?e.message:"USB 연결 실패")}finally{try{r?.releaseLock()}catch{};reader.current=null;try{await p?.close()}catch{};port.current=null;usbActive.current=false;busy.current=false;if(mounted.current)setUsb(false)}}
 async function disconnect(){await reader.current?.cancel().catch(()=>{})}
 const fresh=reading!==null&&now-reading.at<15000&&now-reading.at>=-10000
 return {level:fresh?reading!.value:null,source:fresh?reading!.source:null,usb,notice,connect,disconnect}
}
