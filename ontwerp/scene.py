# Rekent de achtergronden van intro, inloggen en Home uit (public/beeld/*.webp).
# Geen foto en geen licentie: alles komt uit deze formules. Nodig: numpy, Pillow.
#   python3 ontwerp/scene.py weg|donker|plek     (ongeveer een minuut per beeld)
# Zit niet in de app en niet in CI; alleen nodig om een beeld aan te passen.
# De horizon staat vast (1236 van 2400, 1470 van 2090) en pidlane-stijl.css rekent
# daarmee (--g-hor…): verander je hem hier, dan daar ook.
import os,sys
import numpy as np
from PIL import Image
rng=np.random.default_rng(7)
def noise(n,b):  # tegelbare fbm via spectrum
    k=np.fft.fftfreq(n)[:,None];l=np.fft.rfftfreq(n)[None];r=np.hypot(k,l);r[0,0]=1
    s=np.fft.irfft2(np.fft.rfft2(rng.normal(size=(n,n)))*r**-b,s=(n,n));s-=s.mean();return s/s.std()
N1=noise(1024,1.0);N2=noise(1024,1.9);N3=noise(1024,.35)
def samp(T,x,y):
    n=T.shape[0];x=np.nan_to_num(x);y=np.nan_to_num(y);i=np.floor(x);j=np.floor(y);a=x-i;b=y-j;i=i.astype(np.int64)%n;j=j.astype(np.int64)%n;i2=(i+1)%n;j2=(j+1)%n
    return (T[j,i]*(1-a)+T[j,i2]*a)*(1-b)+(T[j2,i]*(1-a)+T[j2,i2]*a)*b
def blur(I,sx,sy=None):
    sy=sy or sx;h,w=I.shape[:2];p=int(min(3*max(sx,sy),400));J=np.pad(I,((p,p),(p,p),(0,0)),mode='edge');H,W=J.shape[:2]
    g=np.exp(-2*(np.pi*np.fft.fftfreq(H)[:,None]*sy)**2)*np.exp(-2*(np.pi*np.fft.rfftfreq(W)[None]*sx)**2)
    return np.fft.irfft2(np.fft.rfft2(J,axes=(0,1))*g[...,None],s=(H,W),axes=(0,1))[p:p+h,p:p+w]
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
C=lambda *c:np.array(c,float)
WIT,WARM,ROOD=C(1.,.80,.56),C(1.,.66,.34),C(1.,.045,.03)
def scene(W,H,hy,f,ch,mode,sporen=True):
    K=(1500 if mode=='bocht' else 1180)*W/1080;KY=K*(.40 if mode=='bocht' else .50)  # vaste maat, los van de uitsnede
    Y,X=np.mgrid[0:H,0:W].astype(float);px=X-W/2;dy=Y-hy
    I=np.zeros((H,W,3));t=np.clip(-dy/KY,0,1.6)[...,None]
    # blauwe uur: gloed bij de horizon, diep boven
    a=np.exp(-((px/W-.12)/.55)**2)[...,None]
    sky=C(.004,.008,.022)*1+C(.012,.05,.125)*np.exp(-t*3.2)+C(.16,.15,.17)*np.exp(-t*11)*(.35+.65*a)+C(.42,.17,.055)*np.exp(-t*30)*a
    zz=1/(np.clip(-dy,2,None)/K+.03);cl=samp(N2,px/W*zz*26+80,zz*60)*.7+samp(N1,px/W*zz*60,zz*130)*.25
    sky*=1+.55*np.clip(cl,-1.4,1.8)[...,None]*np.clip(1-t*.6,.1,1)
    # bosrand en heuvels
    hl=K*(.017+.006*samp(N2,X/W*150+300,0*X)+.0022*samp(N1,X/W*900,0*X+9));hl2=K*(.032+.012*samp(N2,X/W*60+610,0*X+50))
    m2=ss(-1,1,hl2+dy)[...,None];sky=sky*(1-m2)+(C(.012,.022,.045)+.10*sky)*m2
    m1=ss(-1,1,hl+dy)[...,None];sky=sky*(1-m1)+C(.0025,.004,.008)*m1
    for _ in range(70):  # verre lichtjes
        x=rng.uniform(0,W);y=hy-rng.uniform(0,.013)*K;b=rng.exponential(1.1);r=rng.uniform(.8,1.7);col=[WARM,WIT,C(.6,.8,1)][rng.integers(3)]
        x0,x1,y0,y1=int(max(x-9,0)),int(x+10),int(max(y-9,0)),int(y+10);sky[y0:y1,x0:x1]+=(np.exp(-((X[y0:y1,x0:x1]-x)**2+(Y[y0:y1,x0:x1]-y)**2)/(2*r*r))*b)[...,None]*col
    I=sky*(dy<=0)[...,None]
    d=np.clip(dy,.35,None);g=(dy>0)
    def veld(h):
        z=(ch-h)*f/d;x=px*z/f
        if mode=='bocht': return x,z,x-(2.0+.000001*z)-BOCHT(z)
        return x,z,(z-(15+1.15*x+.012*x*x))*.62
    BOCHT=lambda z:-1.5+34*np.sin(np.minimum(z,420)/88-.25)*ss(5,150,z)*.9+3
    x,z,u=veld(0);dist=np.hypot(np.hypot(x,z),ch);cos=ch/dist;F=.03+.97*(1-cos)**5
    if mode!='bocht': u=u
    korrel=samp(N3,x*46,z*46)*np.clip(9/z,0,1)+.6*samp(N1,x*13,z*13)*np.clip(35/z,0,1);vlek=samp(N2,x*7+30,z*5)
    nat=ss(-.5,1.1,vlek)*.8+.2
    alb=np.clip(.030*(1+.26*korrel+.22*vlek),.004,None)
    foot=z*z/(ch*f)
    if mode=='bocht':
        weg=ss(.4,-.2,np.abs(u)-10.4);alb=alb*weg+(.010*(1+.5*korrel))*(1-weg);nat=nat*weg
    amb=C(.16,.24,.42)*.42;G=alb[...,None]*amb
    # lantaarns: lichtpoelen op het wegdek
    LP=[]
    if mode=='bocht':
        for k in range(14):
            zz=16+k*27;xl=2.0+BOCHT(zz)+(-1)**k*11.4*0-11.6;LP.append((xl,zz));r2=(x-xl-3)**2+(z-zz)**2;G+=(alb*60/(60+r2)*1.5)[...,None]*WARM*1.6*np.exp(-zz/220)
        # eigen strepen
        def lijn(p,b,dash):
            q=np.abs(u-p);w=b+np.hypot(0,np.minimum(foot*.0+z/f*.9,2));k=ss(w,w*.45,q)
            if dash: k=k*ss(.0,.06,np.sin(z*2*np.pi/12)-.25)*np.clip(2.2-foot*.25,0,1)+0
            return k
        L=lijn(-9.6,.11,0)+lijn(9.6,.11,0)+lijn(-.35,.09,0)*0
        for p in(-6.4,-3.3,3.3,6.4):L=L+lijn(p,.075,1)
        L=np.clip(L,0,1)*(1-.35*np.clip(korrel,0,1));G+=(L*.55)[...,None]*(amb*.9+WARM*.10)*np.exp(-z/160)[...,None]
        # middenberm
        mb=ss(.95,.8,np.abs(u));G=G*(1-mb[...,None])+mb[...,None]*C(.006,.010,.012)*(1+.4*korrel[...,None])
    else:
        r2=(x/2.7)**2+((z-7.2)/2.6)**2;G+=(alb*.8*np.exp(-r2*.45))[...,None]*C(.80,.9,1.);G*=.62
        q=np.abs(u+2.2);G+=(ss(.16,.09,q)*.16*(1-.4*np.clip(korrel,0,1)))[...,None]*C(.8,.9,1)
    # spiegeling van de lucht
    kl=sky[int(hy-KY*.07):int(hy)-1].mean((0,1));G+=(F*nat*.8)[...,None]*(kl*1.3+C(.01,.03,.07))
    I+=G*g[...,None]
    # lichtsporen
    S=np.zeros_like(I);R=np.zeros_like(I)
    def spoor(p,h,col,i,b=.045,wob=0.):
        for hh,doel in((h,S),(-h,R)):
            x,z,u=veld(hh);v=u-p-wob*np.sin(z*.05+p*3);gy,gx=np.gradient(v);gr=np.hypot(gx,gy)+1e-9;dp=np.abs(v)/gr
            w=np.hypot(1.0*W/1080,b*f/z);k=np.exp(-(dp/w)**2)*g*np.minimum(1,1.3*W/1080/np.maximum(gr*0+w,1e-3)+.55)
            k=np.where(gr>3.5,0,k)*(1/(1+np.exp(-(z-(4 if mode=='bocht' else 9))*2)))
            doel+=(k*i*np.exp(-z/ (150 if mode=='bocht' else 60)))[...,None]*col
    if not sporen: pass
    elif mode=='bocht':
        for ln in(-8,-4.9,-2):
            for n in range(4):
                c=ln+rng.normal(0,.34);i=rng.uniform(.10,.62)
                for s in(-.72,.72):spoor(c+s,rng.uniform(.6,.85),WIT*(1-.1*rng.random()) if rng.random()<.75 else C(.75,.88,1),i,.03,rng.uniform(0,.12))
        for ln in(2,4.9,8):
            for n in range(5):
                c=ln+rng.normal(0,.34);i=rng.uniform(.14,.8)
                for s in(-.72,.72):spoor(c+s,rng.uniform(.75,1.0),ROOD+C(0,.05,.01)*rng.random(),i,.03,rng.uniform(0,.12))
        for n in range(3):spoor(rng.uniform(3,8),1.4,C(1,.36,.03),.4,.025)
    else:
        for n in range(9):spoor(rng.uniform(0,2.6),rng.uniform(.6,.95),ROOD+C(0,.05,.01)*rng.random(),rng.uniform(.10,.42),.035,.1)
        for n in range(8):spoor(rng.uniform(5,11),rng.uniform(.6,.9),WIT,rng.uniform(.06,.34),.035,.1)
        S=blur(S,2.6)*1.5   # buiten de scherpte
    I+=S
    ruw=(blur(R,5*W/1080,26*W/1080)*2.6+blur(R,1.6,7)*.9)*(1 if mode=='bocht' else .30)
    I+=ruw*(np.clip(F*2.2+.05,0,.6)*nat)[...,None]*(1-.25*np.clip(korrel,-1,1))[...,None]*g[...,None]
    # masten en lampen
    if mode=='bocht':
        M=np.zeros((H,W,3));occ=np.zeros((H,W))
        for xl,zz in LP:
            sx=W/2+xl*f/zz;y0=hy+ch*f/zz;y1=hy+(ch-9.5)*f/zz;w=max(.07*f/zz,.8);arm=2.2*f/zz
            if y0>H*1.5:continue
            occ=np.maximum(occ,ss(w,w*.5,np.abs(X-sx))*(Y>y1)*(Y<y0));q=np.abs(Y-(y1-(X-sx)*.10));occ=np.maximum(occ,ss(w*.9,w*.4,q)*(X>sx)*(X<sx+arm))
            r=max(.16*f/zz,1.1);M+=(np.exp(-(((X-sx-arm)/(r*1.9))**2+((Y-y1+arm*.10)/(r*.8))**2))*16*np.exp(-zz/260))[...,None]*C(1,.74,.44)
        I=I*(1-.86*occ[...,None])+M
    s=W/1080
    B=blur(np.minimum(I,14),5*s)*.20+blur(np.minimum(I,14),18*s)*.13+blur(np.minimum(I,14),60*s)*.10+blur(np.minimum(I,14),170*s)*.07
    I=I*.82+B
    haze=np.exp(-np.abs(dy)/(K*.05))[...,None];I+=haze*C(.020,.016,.016)*(.3+a)
    vg=1-.35*((px/W*1.55)**2)[...,None];I=I*vg*1.55
    I=(I*(2.51*I+.03))/(I*(2.43*I+.59)+.14)
    I=np.clip(I,0,1);I=np.where(I<=.0031308,12.92*I,1.055*I**(1/2.4)-.055)
    I+=rng.normal(0,.0065,(H,W,1));return Image.fromarray((np.clip(I,0,1)*255+.5).astype('uint8'))
DOEL=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','beeld')
if __name__=='__main__':
    wat=sys.argv[1]
    if wat=='weg': b=scene(1080,2400,1236,900,7.5,'bocht')
    elif wat=='donker': b=scene(1080,2400,1236,900,7.5,'bocht',False).resize((720,1600),3)
    else: b=scene(1080,2090,1470,1150,1.35,'stil')
    b.save(os.path.join(DOEL,{'weg':'weg.webp','donker':'weg-donker.webp','plek':'plek.webp'}[wat]),quality=80,method=6)
