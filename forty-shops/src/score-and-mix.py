import json,numpy as np,soundfile as sf,subprocess,mido,scipy.signal as S
SR=48000; TOT=61.2; N=int(SR*TOT); P='/home/user/Claude-edit/forty-shops/assets/audio/'
SF='/root/.claude/skills/media-use/audio/assets/sfx/'
L=dict(l1=.15,l2=3.8,l3=6.3,l4=11.7,l5=13.2,l6=17.1,l6b=22.3,l7=25.5,l7b=29.8,l8=33.2,l9=38.3,l10a=42.2,l10b=44.6,l10c=47.0,l11=49.7,l12=52.7,l12b=56.6)
json.dump(L,open('sched.json','w'))
db=lambda x:10**(x/20)
def add(buf,a,t,g=1,pan=0):
    i=int(t*SR); 
    if a.ndim==1: a=np.stack([a*(1-max(0,pan)),a*(1+min(0,pan))],1)
    a=a[:max(0,N-i)]; buf[i:i+len(a)]+=a*g
# ---- voice
vo=np.zeros((N,2))
for k,t in L.items():
    a,sr=sf.read(f'v_af_heart/{k}.wav'); a=S.resample_poly(a,2,1); a=a/np.sqrt(np.mean(a[abs(a)>.02]**2))*.12
    f=int(.008*SR); a[:f]*=np.linspace(0,1,f); a[-f*3:]*=np.linspace(1,0,f*3); add(vo,a,t)
vo=S.sosfilt(S.butter(2,85,'hp',fs=SR,output='sos'),vo,axis=0)
air=S.sosfilt(S.butter(1,5200,'hp',fs=SR,output='sos'),vo,axis=0); vo=vo+.25*air
vo=np.tanh(vo*1.5)/1.35
# ---- score: 100 bpm, GM samples
B=.6; ev=[]
def n(ch,p,t,d,v): ev.append((t,1,ch,p,int(v))); ev.append((t+d,0,ch,p,0))
CH=dict(pizz=0,mar=1,pno=2,str=3,bass=4,glk=5,spic=6,cello=7,warm=8,harp=10)
PR=dict(pizz=45,mar=12,pno=0,str=48,bass=32,glk=9,spic=48,cello=42,warm=89,harp=46); DR=9
D_=dict(D=[50,57,62,66,69],A=[45,57,61,64,69],Bm=[47,54,59,62,66],G=[43,55,59,62,67],Dm=[50,57,62,65,69],Bb=[46,53,58,62,65],F=[41,53,57,60,65],C=[48,55,60,64,67],Gm=[43,55,58,62,67],Am=[45,52,57,60,64])
# A: sunny street
for b,c in enumerate(['D','Bm','G','A']):
    t=b*2.4; c=D_[c]
    for i,x in enumerate([1,3,2,4,3,2,4,3]): n(CH['pizz'],c[x],t+i*.3,.25,74+8*(i%2==0)); n(CH['mar'],c[x]+12,t+i*.3,.28,50 if i%2 else 66)
    for q in (0,2): n(CH['bass'],c[0]-12 if c[0]>45 else c[0],t+q*B,.9,82)
    for q in range(4): n(DR,70,t+q*B+.3,.1,48); n(DR,37,t+q*B,.1,28 if q%2 else 0) if q%2 else None
    n(CH['str'],c[2],t,2.3,34); n(CH['str'],c[3],t,2.3,34)
for i,x in enumerate([74,76,78,81]): n(CH['glk'],x,4.8+[0,.6,.9,1.8][i],.8,52)
n(CH['pizz'],69,9.6,.25,80); n(CH['pizz'],73,9.9,.25,86)
# B: dark
n(CH['warm'],38,10.3,6.4,52); n(CH['cello'],38,11.4,5.0,42)
for t,p,v in [(11.7,62,58),(12.0,65,52),(12.3,69,58),(13.8,61,46),(15.4,74,72),(15.4,50,76),(15.4,38,80)]: n(CH['pno'],p,t,2.6,v)
# C: the hundred, pulse builds (bar grid 2.4 from 16.8)
for b,c in enumerate(['Dm','Bb','F','C']):
    t=16.8+b*2.4; c=D_[c]
    for i in range(8): n(CH['spic'],c[1+[0,2,1,2,0,3,1,2][i]],t+i*.3,.13,50+b*9+(8 if i%2==0 else 0)); n(CH['pizz'],c[1+[0,2,1,2,0,3,1,2][i]],t+i*.3,.2,56+b*6)
    n(CH['cello'],c[0],t,2.3,56+b*6)
    if b>=1:
        for q in range(4): n(DR,36,t+q*B,.1,54+b*7)
n(CH['str'],74,23.4,2.9,74); n(CH['str'],69,23.4,2.9,70); n(CH['str'],65,23.4,2.9,66); n(DR,49,23.4,1.5,58)
for i in range(3): n(CH['glk'],[74,77,81][i],23.4+i*.15,.9,64)
# D: same question, new answer
for b,c in enumerate(['Dm','Gm','Bb','Am','Dm']):
    t=26.4+b*2.4; c=D_[c]
    for i in range(8):
        n(CH['mar'],c[[1,3,4,2,3,1,4,3][i]]+12,t+i*.3,.2,60+(10 if i in(0,3,6) else 0)); n(DR,42,t+i*.3,.05,30+(10 if i%2 else 0))
    for q in (0,1.5,3): n(CH['bass'],c[0]-12 if c[0]>45 else c[0],t+q*B,.5,80)
    n(DR,37,t+B,.1,42); n(DR,37,t+3*B,.1,42); n(CH['str'],c[2],t,2.35,38+b*4); n(CH['str'],c[3],t,2.35,38+b*4)
# E: hope, one layer per hit (bars from 38.4)
for b,c in enumerate(['Bb','F','C','G','A']):
    t=38.4+b*2.4; c=D_[c]; e=1.8 if b==4 else 2.4
    for i in range(int(e/.3)): n(CH['pno'],c[[0,2,3,4,3,2,4,3][i]]+(12 if i else 0),t+i*.3,.55,56+b*5+(6 if i%4==0 else 0))
    for x in (1,2,3): n(CH['str'],c[x]+(12 if b>2 else 0),t,e-.05,40+b*8)
    n(CH['cello'],c[0],t,e-.05,56+b*5)
    if b>=2:
        for q in range(int(e/B)): n(DR,36,t+q*B,.1,52+b*5); n(DR,70,t+q*B+.3,.1,46)
for t,p in ((44.4,79),(46.8,83),(49.2,85)): n(CH['glk'],p,t,1.2,78); n(CH['harp'],p-12,t,1.2,80)
# F: lights on
for b,(c,e) in enumerate([('D',2.4),('G',2.4),('Bm',2.4),('A',1.2)]):
    t=51.0+b*2.4; c=D_[c]
    for i in range(int(e/.3)): x=c[[1,2,3,4,3,2,4,3][i]]+12; n(CH['pizz'],x,t+i*.3,.25,84); n(CH['mar'],x,t+i*.3,.3,64); n(CH['pno'],x-12,t+i*.3,.4,62)
    for x in c[1:]: n(CH['str'],x+12,t,e,72 if b else 88)
    n(CH['cello'],c[0],t,e,80); n(CH['bass'],c[0]-12 if c[0]>45 else c[0],t,e*.5,96)
    for q in range(int(e/B)): n(DR,36,t+q*B,.1,84); n(DR,70,t+q*B+.3,.1,54); (n(DR,39,t+q*B,.1,46) if q%2 else None)
n(DR,49,51.0,2,84)
for i,x in enumerate([74,78,81,86,90]): n(CH['glk'],x,51.0+i*.15,1.4,76); n(CH['harp'],x-12,51.0+i*.15,1.4,86)
for x in (38,50,57,62,66,69,74): n(CH['str'],x,59.4,1.75,70); n(CH['pno'],x,59.4,1.8,70)
n(CH['glk'],86,59.4,1.6,66); n(CH['glk'],90,59.7,1.4,58)
mf=mido.MidiFile(ticks_per_beat=600); tr=mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo',tempo=600000))
VOL=dict(pizz=100,mar=74,pno=92,str=78,bass=92,glk=62,spic=72,cello=84,warm=70,harp=78); PAN=dict(pizz=44,mar=84,pno=64,str=64,bass=64,glk=92,spic=40,cello=74,warm=64,harp=36)
for k,c in CH.items(): tr.append(mido.Message('program_change',channel=c,program=PR[k])); tr.append(mido.Message('control_change',channel=c,control=7,value=VOL[k])); tr.append(mido.Message('control_change',channel=c,control=10,value=PAN[k])); tr.append(mido.Message('control_change',channel=c,control=91,value=62))
tr.append(mido.Message('control_change',channel=9,control=7,value=84)); last=0
for t,on,ch,p,v in sorted(ev): k=round(t*1000); tr.append(mido.Message('note_on' if on else 'note_off',channel=ch,note=p,velocity=v,time=k-last)); last=k
mf.save('score.mid')
subprocess.run(['fluidsynth','-ni','-r',str(SR),'-g','0.6','-F','score.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2','score.mid'],check=True,capture_output=True)
m,_=sf.read('score.wav'); mu=np.zeros((N,2)); m=m[:N]; mu[:len(m)]=m
# hard dark at lights-out: the sunny tail chokes; a breath of silence before the lights return
tt=np.arange(N)/SR; g=np.ones(N); g[(tt>10.2)&(tt<10.32)]=np.linspace(1,0,((tt>10.2)&(tt<10.32)).sum()); 
z=(tt>=10.32)&(tt<11.3); g[z]=np.linspace(0,1,z.sum())**2
z=(tt>=50.35)&(tt<50.97); g[z]=np.linspace(1,0,z.sum())**.6*.5; g*=np.interp(tt,[0,.05,60.4,61.2],[0,1,1,0]); mu*=g[:,None]
mu/=np.sqrt(np.mean(mu**2)); mu*=.05
# ---- effects
fx=np.zeros((N,2)); C={}
def ld(x,rate=1.0,maxd=None):
    if x not in C:
        subprocess.run(['ffmpeg','-v','error','-y','-i',SF+x+'.mp3','-ar',str(SR),'-ac','1','_t.wav']); a,_=sf.read('_t.wav'); a/=abs(a).max(); on=np.argmax(abs(a)>.12); C[x]=a[max(0,on-200):]
    a=C[x]
    if rate!=1: a=np.interp(np.arange(0,len(a)-1,rate),np.arange(len(a)),a)
    if maxd: a=a[:int(maxd*SR)].copy(); f=min(len(a)//2,int(.08*SR)); a[-f:]*=np.linspace(1,0,f)
    return a
def rev(a): return a[::-1]
add(fx,ld('whoosh-short',.8),3.75,.16)
add(fx,ld('pop'),7.2,.32)
for i in range(9): add(fx,ld('key-press',1+.05*(i%3),.12),7.9+i*.15,.13)
add(fx,ld('impact-bass-1'),10.22,.62)
for k in range(20): add(fx,ld('click',.55+.012*k,.2),T0:=10.2+k*.055,.10+.013*k,(-.4 if k%2 else .4))
add(fx,ld('whoosh',.7),13.75,.2)
add(fx,ld('impact-bass-2',.9),15.42,.34)
add(fx,ld('whoosh',.85),17.0,.16)
for k in range(6): add(fx,ld('pop',.95+.05*k),18.72+k*.11,.22)
for k in range(39): add(fx,ld('pop',1+.02*k,.15),23.42+k*.021,.09,(-.5 if k%2 else .5))
add(fx,ld('impact-bass-1',1.1),23.42,.4)
for t in (28.0,28.95): add(fx,ld('click',.6),t+.02,.3); add(fx,ld('impact-bass-2',1.5,.5),t+.02,.16)
for k in range(28): t=29.7+k*.3; add(fx,ld('click',.75+.1*(k%3),.2),t+.01,.10,(-.4 if k%2 else .4))
for k in (22,25,27): add(fx,ld('ping',1.0,.9),29.7+k*.3+.02,.13)
add(fx,ld('glitch-1',1,.3),34.82,.12)
add(fx,ld('whoosh',.75),38.75,.2)
for i in range(6): add(fx,ld('pop',.8+.1*(i*5%4)),39.8+i*.33+.03,.17,(-.3 if i%2 else .3))
for j,(a,h) in enumerate(zip((42.0,44.45,46.85),(44.4,46.8,49.2))):
    add(fx,ld('whoosh-short',.75+.08*j),a+.02,.2,(.3 if j!=1 else -.3)); add(fx,ld('whoosh-short',1.15),h-.32,.16); add(fx,ld('impact-bass-1',1.25-.1*j,.9),h+.02,.36+.04*j)
r_=ld('riser'); w=int(1.7*SR); r_=r_[-w-int(.25*SR):-int(.25*SR)].copy(); r_*=np.linspace(0,1,len(r_))**1.6; add(fx,r_,51.0-1.7,.2)
add(fx,ld('impact-bass-2'),51.02,.62); add(fx,ld('sparkle'),51.1,.16)
add(fx,ld('whoosh',.7),53.9,.14); add(fx,ld('pop'),56.62,.24); add(fx,ld('pop',1.15),57.87,.24)
# ---- mix: music ducks under the voice
env=np.sqrt(S.sosfiltfilt(S.butter(2,3,fs=SR,output='sos'),np.clip((vo**2).mean(1),0,None)).clip(0)); duck=1/(1+(env/.05).clip(0,2)*.75)
mu*=duck[:,None]*1.35; fx*=.6
for t0,t1 in ((10.2,13),(51,54)):
    q=slice(int(t0*SR),int(t1*SR)); fx[q]*=.7
for k,a in dict(voice=vo,music=mu,effects=fx).items(): sf.write(P+k+'.wav',np.clip(a,-.98,.98),SR,subtype='PCM_16'); print(k,round(20*np.log10(abs(a).max()),1),round(20*np.log10(np.sqrt((a**2).mean())),1))
mix=vo+mu+fx; sf.write('mix.wav',mix,SR,subtype='FLOAT')
print(subprocess.run('ffmpeg -hide_banner -i mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E "I:|Peak:|LRA:"',shell=True,capture_output=True,text=True).stdout)
for a in range(0,61,3): print(a,*[round(20*np.log10(np.sqrt((x[a*SR:(a+3)*SR]**2).mean())+1e-6)) for x in (vo,mu,fx)],end=' | ')
