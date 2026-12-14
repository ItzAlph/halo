// Phase 44: strict local SRT / WebVTT caption normalization. No speech inference.
const MAX=200000,MAX_CUES=500,MAX_MS=900000;
function time44(s,format){
 const m=s.match(format==="srt"?/^(\d{2}):([0-5]\d):([0-5]\d),(\d{3})$/:/^(?:(\d{2}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/);
 if(!m)throw Error("invalid cue timestamp");const n=((Number(m[1]||0)*60+Number(m[2]))*60+Number(m[3]))*1000+Number(m[4]);if(n>MAX_MS)throw Error("caption exceeds 15-minute limit");return n;
}
const fmt=n=>{const s=Math.floor(n/1000);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(v=>String(v).padStart(2,"0")).join(":")+ "."+String(n%1000).padStart(3,"0")};
function parse44(raw,format){
 if(typeof raw!=="string"||!raw.trim()||raw.length>MAX||!["srt","vtt"].includes(format)||/\u0000/.test(raw))throw Error("invalid caption input");
 let text=raw.replace(/^\uFEFF/,"").replace(/\r\n/g,"\n").trim();if(text.includes("\r"))throw Error("unsupported line ending");
 if(format==="vtt"){if(!/^WEBVTT\n\n/.test(text))throw Error("plain WEBVTT header required");text=text.slice(8).trim()}
 const blocks=text.split(/\n[ \t]*\n+/),cues=[];if(blocks.length>MAX_CUES)throw Error("too many cues");
 for(const block of blocks){
 const lines=block.split("\n");let id=null;
 if(format==="srt"){id=lines.shift();if(!/^\d+$/.test(id)||Number(id)!==cues.length+1)throw Error("sequential SRT cue IDs required")}
 else if(!lines[0].includes("-->")){id=lines.shift();if(!id||id.length>80||/^(NOTE|STYLE|REGION)(\s|$)/.test(id))throw Error("unsupported VTT block")}
 const timing=lines.shift(),m=timing?.match(/^(\S+) --> (\S+)$/);if(!m)throw Error("plain cue timing required (no settings)");
 const startMs=time44(m[1],format),endMs=time44(m[2],format);if(endMs<=startMs||cues.length&&startMs<cues.at(-1).endMs)throw Error("overlapping or reversed cues");
 if(!lines.length||lines.some(l=>!l.trim()||/[<>]/.test(l)))throw Error("plain caption text required; markup unsupported");
 cues.push({index:cues.length+1,id,startMs,endMs,text:lines.join("\n")});
 }
 // One line per cue, millisecond offsets retained; exact source cue text preserved separately.
 const transcript=cues.map(c=>fmt(c.startMs)+" "+c.text.replace(/\n/g," ")).join("\n");
 if(transcript.length>20000)throw Error("normalized transcript exceeds model limit");
 return {version:"profitquarry-caption-v44",format,cues,transcript,sourceClass:"USER_SUPPLIED_CAPTIONS_NOT_VERIFIED_TRANSCRIPTION",speechAccuracyVerified:false,automaticApprovalAllowed:false};
}
function tests44(){
 let checks=0;const a=(v,m)=>{if(!v)throw Error(m);checks++},bad=f=>{let ok=false;try{f()}catch{ok=true}a(ok,"reject")};
 const s="1\n00:00:00,125 --> 00:00:02,500\nDaily bars only.\n\n2\n00:00:02,500 --> 00:00:04,000\nLong or cash.",v="WEBVTT\n\n00:00.125 --> 00:02.500\nDaily bars only.\n\n00:02.500 --> 00:04.000\nLong or cash.";
 const r=parse44(s,"srt"),q=parse44(v,"vtt");
 a(r.cues.length===2&&r.cues[0].startMs===125&&r.cues[1].endMs===4000,"ms precision");
 a(r.transcript===q.transcript&&r.transcript.startsWith("00:00:00.125"),"format parity");
 a(parse44("\uFEFF"+s.replace(/\n/g,"\r\n"),"srt").transcript===r.transcript,"BOM CRLF");
 a(parse44(s.replace("Daily bars only.","Daily bars\nonly."),"srt").cues[0].text==="Daily bars\nonly.","original multiline");
 bad(()=>parse44(s.replace("00:00:02,500 --> 00:00:04,000","00:00:02,000 --> 00:00:04,000"),"srt"));
 bad(()=>parse44(s.replace("00:00:04,000","00:00:01,000"),"srt"));bad(()=>parse44(s.replace("00:00:04,000","00:16:00,000"),"srt"));
 bad(()=>parse44(s.replace("2\n00:00:02","3\n00:00:02"),"srt"));bad(()=>parse44(v.replace("00:02.500 -->","00:02.500 align:start -->"),"vtt"));
 bad(()=>parse44(s.replace("Daily bars only.","<b>Daily bars</b>"),"srt"));bad(()=>parse44("x".repeat(200001),"srt"));
 a(!r.speechAccuracyVerified&&!r.automaticApprovalAllowed,"no claim");return {checks,fixture:r};
}
export {parse44,tests44};
