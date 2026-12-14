"""Build local fallback speech. Requires numpy, lameenc, pyopenjtalk-plus
and Piper 1.4.2 with ONNX. See README for voices and input files."""
import sys,json,subprocess,re
from pathlib import Path
import numpy as np
import lameenc

lang=sys.argv[1]
out=Path('public/voice')
out.mkdir(exist_ok=True)
records={}
if lang=='ja':
    import pyopenjtalk as jp
    align=subprocess.Popen([str(Path('e2e-out/hts-frames.exe').resolve()),jp.DEFAULT_HTS_VOICE.decode()],
        stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    def render(text,high):
        labels=jp.extract_fullcontext(text)
        align.stdin.write(str(len(labels))+' '+' '.join(labels)+'\n')
        align.stdin.flush()
        starts=list(map(int,align.stdout.readline().split()))
        assert len(starts)==len(labels)+1
        samples,sr=jp.synthesize(labels,speed=1.07,half_tone=-1 if high else -7)
        assert abs(starts[-1]-1000*len(samples)/sr)<1
        marks=[[ms,re.search(r'-(.+?)\+',label)[1]] for ms,label in zip(starts,labels)]
        return samples[::2]/32768,sr//2,marks
else:
    from piper import PiperVoice, SynthesisConfig
    import onnx,onnxruntime as ort
    v=PiperVoice.load('e2e-out/en.onnx')
    model=onnx.load('e2e-out/en.onnx')
    # Expose this voice's frame counts in addition to its waveform.
    model.graph.output.append(onnx.helper.make_tensor_value_info('/Ceil_output_0',onnx.TensorProto.FLOAT,[1,1,None]))
    opts=ort.SessionOptions()
    opts.intra_op_num_threads=2
    opts.inter_op_num_threads=1
    v.session=ort.InferenceSession(model.SerializeToString(),opts)
    def render(text,high):
        sr=22050
        waves=[]
        marks=[]
        cursor=0
        cfg=SynthesisConfig(speaker_id=high,length_scale=1.17,noise_scale=.5,noise_w_scale=.3)
        for chunk in v.synthesize(text,cfg,include_alignments=True):
            for p in chunk.phoneme_alignments or []:
                if p.num_samples:marks.append([round(cursor*1000/sr),p.phoneme])
                cursor+=p.num_samples
            waves.extend([chunk.audio_float_array,np.zeros(2800)])
            cursor=sum(map(len,waves))
        return np.concatenate(waves),sr,marks

def save(key,a,sr,marks):
    a=np.asarray(a)
    active=np.flatnonzero(np.abs(a)>.013)
    start=max(0,int(active[0]) - sr//16)
    a=a[start:active[-1]+sr//9]
    a=a*.9/np.max(np.abs(a))
    enc=lameenc.Encoder()
    enc.set_bit_rate(56)
    enc.set_in_sample_rate(sr)
    enc.set_channels(1)
    enc.set_quality(3)
    audio=enc.encode((a*32765).astype('<i2').tobytes())+enc.flush()
    (out/(key+'.mp3')).write_bytes(audio)
    # Measured 25ms amplitude windows gate pauses in the movement track.
    step=sr//40
    env=[min(9,round(75*np.sqrt(np.mean(a[i:i+step]**2)))) for i in range(0,len(a),step)]
    records[key]=[''.join(map(str,env)),[[max(0,t-round(1000*start/sr)),p] for t,p in marks]]

if lang=='en' and len(sys.argv)>2:
    import time
    for i in range(8):
        t=time.time()
        a,sr,m=render('Hello, are you a tourist?',i)
        freq=[]
        for s in range(0,len(a)-1024,512):
            part=a[s:s+1024]
            if np.std(part)<.06:continue
            r=np.correlate(part,part,'full')[1023:]
            k=73+np.argmax(r[73:305])
            if r[k]>.38*r[0]:freq.append(sr/k)
        print(i,np.median(freq),len(a)/sr,round(time.time()-t,2),m[:6])
    sys.exit()
lines=json.loads(Path('e2e-out/lines.json').read_text(encoding='utf8'))
for key,text in lines.items():
    if key[:2]!=lang:continue
    high=int(key[2])
    if lang=='en':high=[3,0][high]
    save(key,*render(text,high))
    if len(records)%50==0:print(len(records),flush=True)
if lang=='ja':
    align.stdin.close()
    assert align.wait()==0
(out/(lang+'.json')).write_text(json.dumps(records,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(lang,len(records))
