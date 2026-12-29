"use client";
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FastForward } from "lucide-react";
import { PACE, type FilmScript } from "@/game/film";
import { DEFAULT_AVATAR, familyFor } from "@/game/profile";
import { isSpeaking, speak, stopSpeech, type VoiceRole } from "../../audio/voice";
import type { CinematicRequest } from "../Cinematic";
import { theirSet, theirVoice, yourSet } from "../film/FilmPlayer";
import { usePlayer } from "../Player";
import { JapaCanvas } from "./JapaCanvas";
import { R3FFilmStage, type FilmBeat, type FilmMood } from "./R3FFilmStage";
import type { CastModel } from "../film3d/actors";

const BEATS:{kind:FilmBeat;ms:number}[]=[
 {kind:"arrive",ms:4500},{kind:"say",ms:5000},{kind:"hear",ms:4500},{kind:"pov",ms:5000},
 {kind:"react",ms:4500},{kind:"reply",ms:4500},{kind:"close",ms:4200},
].map(b=>({...b,ms:Math.round((b.ms*PACE)/100)*100}));
const MODEL:Record<FilmScript["circle"],CastModel>={
 family:"player",friend:"roommate",official:"officer",boss:"kovacs",hustler:"agent",faith:"pastor",stranger:"stranger"
};
const moodOf=(s:FilmScript):FilmMood=>s.mood==="up"?"up":s.mood==="down"?"down":"neutral";

export interface R3FFilmCinematicProps {
 req:CinematicRequest;script:FilmScript;speaker:string;particles:ReactNode;
 onReact:()=>void;onDone:()=>void;onFallback:()=>void;
}

/** Production choice film rendered by the shared R3F stage—not a detached scene preview. */
export default function R3FFilmCinematic({req,script,speaker,particles,onReact,onDone,onFallback}:R3FFilmCinematicProps){
 const {t,profile}=usePlayer();
 const [beat,setBeat]=useState(0);
 const beatRef=useRef(0),reacted=useRef(false),timer=useRef<number|undefined>(undefined);
 const runRef=useRef<(index:number)=>void>(()=>{});
 const callbacks=useRef({onReact,onDone,onFallback});
 useEffect(()=>{callbacks.current={onReact,onDone,onFallback};});
 const mine=useMemo(()=>yourSet(req.stage,!!req.canada),[req.stage,req.canada]);
 const theirs=useMemo(()=>theirSet(script.circle,req.stage,!!req.canada),[script.circle,req.stage,req.canada]);
 const together=mine===theirs,call=!together&&script.circle==="family",mood=moodOf(script);
 const name=profile?.username??t("You");
 const yourVoice:VoiceRole=profile?.avatar?.gender==="female"?"you-f":"you-m";
 const otherVoice:VoiceRole=script.moment?.giverName?"official":theirVoice(script.circle,familyFor(profile));
 const subtitles=useMemo(()=>[
  {who:name,text:t(script.think),voice:yourVoice,thought:true},
  {who:name,text:`“${req.spec.line.length>140?req.spec.line.slice(0,137)+"…":req.spec.line}”`,voice:yourVoice,thought:false},
  {who:speaker,text:t(script.hear),voice:otherVoice,thought:false},
  {who:speaker,text:t(script.pov),voice:otherVoice,thought:false},
  null,
  {who:name,text:t(script.reply),voice:yourVoice,thought:false},
  {who:"",text:t(script.close),voice:"narrator" as VoiceRole,thought:false}
 ],[name,t,script,req.spec.line,speaker,yourVoice,otherVoice]);

 useEffect(()=>{
  let alive=true;
  const run=(index:number)=>{
   if(!alive)return;
   window.clearTimeout(timer.current);
   if(index>=BEATS.length){stopSpeech();callbacks.current.onDone();return;}
   beatRef.current=index;setBeat(index);
   const sub=subtitles[index];if(sub)speak(sub.text,sub.voice,sub.thought);
   if(index===4&&!reacted.current){reacted.current=true;callbacks.current.onReact();}
   const wait=(elapsed:number)=>{
    if(!alive)return;
    if(isSpeaking()&&elapsed<8000)timer.current=window.setTimeout(()=>wait(elapsed+150),150);
    else run(index+1);
   };
   timer.current=window.setTimeout(()=>wait(0),BEATS[index].ms);
  };
  runRef.current=run;reacted.current=false;run(0);
  return()=>{alive=false;window.clearTimeout(timer.current);stopSpeech();};
 },[subtitles]);

 const current=BEATS[beat],sub=subtitles[beat];
 const slug=beat===0?req.location??null:(beat===2||beat===3)?(call?t("On the phone"):!together?`${t("Their side")} · ${speaker}`:null):null;
 const next=()=>runRef.current(beatRef.current+1);
 const finish=()=>{window.clearTimeout(timer.current);stopSpeech();callbacks.current.onDone();};
 return <div className="cine-backdrop film-backdrop" role="dialog" aria-modal="true" aria-label="Choice film in 3D">
  <div className="film-card first">
   <div className={`film-frame film-3d tone-${req.spec.tone}`} style={{"--ms":`${current.ms}ms`} as React.CSSProperties}>
    <JapaCanvas className="absolute inset-0 h-full w-full" cameraPosition={[0,3.7,11]} background="#18202a">
     <R3FFilmStage kind={mine} other={MODEL[script.circle]} playerAvatar={profile?.avatar??DEFAULT_AVATAR}
      beat={current.kind} mood={mood} onFallback={()=>callbacks.current.onFallback()}/>
    </JapaCanvas>
    {slug?<div className="film-slug" key={`s${beat}`}>{slug}</div>:null}
    {beat===4?<Fragment>{particles}{req.spec.label?<div className="lower-third"><b>{req.spec.label.replace(/_/g," ")}</b></div>}
     <div className="stat-thirds">{req.spec.deltas.slice(0,4).map((d,i)=><span className={d.good?"up":"down"} style={{"--i":i} as React.CSSProperties} key={d.key}>
      {d.value>0?"+":"−"}{Math.abs(d.value).toLocaleString()} <small>{d.label}</small></span>)}</div></Fragment>:null}
    {sub?<p className={`film-sub ${sub.thought?"thought":""}`} key={`t${beat}`}>{sub.who?<b>{sub.who}</b>:null}{sub.text}</p>:null}
    <div className="film-bars"/>{beat===6?<div className="film-fadeout"/>:null}
   </div>
   <div className="film-controls"><span>3D · {beat+1} / {BEATS.length}</span><span className="flex items-center gap-2">
    <button type="button" onClick={next} className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 font-semibold text-zinc-300 hover:text-white">Next shot ›</button>
    <button type="button" onClick={finish} className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 font-semibold text-zinc-300 hover:text-white"><FastForward className="h-3 w-3"/> Skip film</button>
   </span></div>
  </div>
 </div>;
}