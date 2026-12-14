import json, pathlib, subprocess, tempfile, wave
from media_prepare import prepare, sha
def run(*args): subprocess.run(args,check=True,capture_output=True,timeout=60)
def reject(fn):
    try: fn()
    except (ValueError, subprocess.CalledProcessError): return
    raise AssertionError("expected rejection")
with tempfile.TemporaryDirectory(prefix="pq-media-") as tmp:
    root=pathlib.Path(tmp);video=root/"fixture.mp4";silent=root/"silent.mp4"
    run("ffmpeg","-nostdin","-v","error","-f","lavfi","-i","color=c=blue:s=160x90:r=10:d=2","-f","lavfi","-i","sine=frequency=440:sample_rate=44100:duration=2","-c:v","mpeg4","-c:a","aac","-shortest",str(video))
    run("ffmpeg","-nostdin","-v","error","-f","lavfi","-i","color=c=blue:s=160x90:r=10:d=1","-c:v","mpeg4",str(silent))
    reject(lambda:prepare(video,root/"denied",False));assert not (root/"denied").exists()
    out=root/"prepared";r=prepare(video,out,True)
    assert r["sourceSha256"]==sha(video)
    assert r["audioSha256"]==sha(out/"audio.wav")
    with wave.open(str(out/"audio.wav"),"rb") as w:
        assert (w.getnchannels(),w.getframerate(),w.getsampwidth())==(1,16000,2)
        assert 1.9<=w.getnframes()/16000<=2.1
    assert (out/"COMPLETE").exists() and json.loads((out/"receipt.json").read_text())==r
    assert not r["speechRecognitionPerformed"] and not r["speechAccuracyVerified"]
    reject(lambda:prepare(video,out,True))
    reject(lambda:prepare(silent,root/"no-audio",True));assert not (root/"no-audio").exists()
    bad=root/"bad.mp4";bad.write_bytes(b"not a video")
    reject(lambda:prepare(bad,root/"corrupt",True));assert not (root/"corrupt").exists()
    git=root/"repo";git.mkdir();(git/".git").mkdir();reject(lambda:prepare(video,git/"out",True))
    print(json.dumps({"mediaChecks":10,"fixture":"GENERATED_VIDEO_AND_TONE_NOT_SPEECH","sampleRateHz":r["sampleRateHz"],"channels":r["channels"],"audioDurationSeconds":r["audioDurationSeconds"],"speechRecognitionPerformed":False}))
