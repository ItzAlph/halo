#!/usr/bin/env python3
"""Private local media normalization. Requires installed ffmpeg/ffprobe; no ASR."""
import argparse, hashlib, json, pathlib, shutil, subprocess, wave
MAX_BYTES=100*1024*1024
MAX_SECONDS=900
FORMATS="mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,wav,mp3"
def outside(path):
    for p in (path,*path.parents):
        if (p/".git").exists(): raise ValueError("private media paths must be outside Git worktrees")
def sha(path):
    h=hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda:f.read(1024*1024),b""): h.update(chunk)
    return h.hexdigest()
def run(args,timeout):
    return subprocess.run(args,check=True,capture_output=True,timeout=timeout).stdout
def prepare(source,output,permission=False):
    if permission is not True: raise ValueError("explicit source processing permission required")
    source=pathlib.Path(source).resolve(strict=True)
    output=pathlib.Path(output)
    parent=output.parent.resolve(strict=True); output=parent/output.name
    outside(source.parent);outside(parent)
    if not source.is_file() or not 0<source.stat().st_size<=MAX_BYTES or source.suffix.lower() not in (".mp4",".mov",".m4a",".webm",".mkv",".wav",".mp3"): raise ValueError("unsupported local media or size")
    if output.exists() or output.is_symlink(): raise ValueError("output exists")
    before=sha(source)
    info=json.loads(run(["ffprobe","-v","error","-protocol_whitelist","file,pipe","-format_whitelist",FORMATS,"-show_entries","format=duration,format_name:stream=index,codec_type","-of","json",str(source)],30))
    duration=float(info["format"]["duration"])
    if not 0<duration<=MAX_SECONDS or not any(s["codec_type"]=="audio" for s in info["streams"]): raise ValueError("duration or audio stream invalid")
    output.mkdir(mode=0o700)
    try:
        audio=output/"audio.wav"
        run(["ffmpeg","-nostdin","-v","error","-xerror","-protocol_whitelist","file,pipe","-format_whitelist",FORMATS,"-i",str(source),"-map","0:a:0","-vn","-sn","-dn","-t",str(MAX_SECONDS),"-ac","1","-ar","16000","-c:a","pcm_s16le","-n",str(audio)],120)
        with wave.open(str(audio),"rb") as w:
            frames=w.getnframes();rate=w.getframerate()
            if w.getnchannels()!=1 or rate!=16000 or w.getsampwidth()!=2 or not 0<frames<=MAX_SECONDS*rate: raise ValueError("normalized audio contract")
        if sha(source)!=before: raise ValueError("source changed during conversion")
        audio.chmod(0o600)
        receipt={"version":"profitquarry-media-v44","sourceSha256":before,"sourceBytes":source.stat().st_size,"container":info["format"]["format_name"],"reportedDurationSeconds":duration,"audioSha256":sha(audio),"sampleRateHz":rate,"channels":1,"sampleWidthBytes":2,"frames":frames,"audioDurationSeconds":frames/rate,"sourcePermissionAttested":True,"speechRecognitionPerformed":False,"speechAccuracyVerified":False,"qualification":"LOCAL_AUDIO_PREPARATION_ONLY"}
        with (output/"receipt.json").open("x") as f: json.dump(receipt,f,indent=2);f.write("\n")
        (output/"receipt.json").chmod(0o600)
        with (output/"COMPLETE").open("x") as f:f.write("Audio preparation only; no transcription.\n")
        (output/"COMPLETE").chmod(0o600)
        return receipt
    except BaseException:
        shutil.rmtree(output);raise
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source");p.add_argument("output");p.add_argument("--permission-confirmed",action="store_true");a=p.parse_args()
    prepare(a.source,a.output,a.permission_confirmed)
    print("Private audio prepared. No speech recognition performed.")
