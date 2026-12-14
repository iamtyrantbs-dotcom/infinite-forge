# 도트 그리기 도구 (대장간 팔레트)
# 규칙: 빛은 왼쪽 위, 반대편에 보조색 반사광, 본체는 약 44px, 사방 여백 유지
import math, random, sys
from PIL import Image
N=64; BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
hx=lambda h:tuple(int(h[i:i+2],16) for i in(1,3,5))
mix=lambda a,b,t:tuple(round(a[i]+(b[i]-a[i])*t) for i in range(3))
NIGHT=hx("#1d0f1c"); CREAM=hx("#fff4e2"); OUT=hx("#140a10"); GOLD=hx("#ffce7a")
def ramp(h):
    b=hx(h); return [mix(NIGHT,b,.12),mix(NIGHT,b,.38),mix(NIGHT,b,.7),b,mix(b,CREAM,.36),mix(b,CREAM,.68),CREAM]
TIERS=[("#a06ae6","#7fe9dc"),("#3fa6d8","#f79ad6"),("#e667ae","#ffd27a"),("#45bf9c","#b48cff"),("#ee9a52","#ff8fb4"),("#6a7ff0","#ffc6ec"),("#e2587c","#7fdcf0")]
class C:
    def __init__(s,A,B):
        s.A=ramp(A); s.B=ramp(B); s.G=ramp("#f2b45e"); s.p={}; s.g={}
    def q(s,R,v,x,y,d=.55):
        i=int(v*6+(BAY[(y&3)*4+(x&3)]/16-.47)*d+.5); return R[max(0,min(6,i))]
    def put(s,x,y,c):
        if 1<=x<N-1 and 1<=y<N-1: s.p[(x,y)]=c
    def area(s,x0,y0,x1,y1):
        for y in range(max(1,int(y0)),min(N-1,int(y1)+2)):
            for x in range(max(1,int(x0)),min(N-1,int(x1)+2)): yield x,y
    def glow(s,cx,cy,r,R,k=1):
        for x,y in s.area(cx-r,cy-r,cx+r,cy+r):
            d=math.hypot(x-cx,y-cy)/r
            if d<1:
                a=(1-d)**1.5*k*1.15; a=int(a*5+BAY[(y&3)*4+(x&3)]/16*.9)/5*.5
                if a>0 and a>s.g.get((x,y),(0,0,0,0))[3]: s.g[(x,y)]=(*R[3],a)
    def ball(s,cx,cy,r,R,tex=None,bounce=None,clip=None,amb=.1):
        bounce=bounce or s.B
        for x,y in s.area(cx-r,cy-r,cx+r,cy+r):
            dx,dy=(x-cx)/r,(y-cy)/r; d=dx*dx+dy*dy
            if d>1 or(clip and not clip(x,y)): continue
            z=math.sqrt(1-d); l=-.56*dx-.62*dy+.55*z; v=amb+.78*max(0,l)
            RR=R
            if tex:
                t=tex(dx,dy,z)
                if isinstance(t,tuple): RR,t=t
                v+=t
            if d>.8 and dx+dy>.75: s.put(x,y,s.q(bounce,.45,x,y)); continue
            if l>.93: v=max(v,.93)
            s.put(x,y,s.q(RR,v,x,y))
    def poly(s,P,R,v,v2=None):
        ys=[p[1] for p in P]; xs=[p[0] for p in P]; y0,y1=min(ys),max(ys)
        for x,y in s.area(min(xs),y0,max(xs),y1):
            px,py=x+.01,y+.01; ins=False
            for i in range(len(P)):
                a,b=P[i],P[i-1]
                if (a[1]>py)!=(b[1]>py) and px<(b[0]-a[0])*(py-a[1])/(b[1]-a[1])+a[0]: ins=not ins
            if ins: s.put(x,y,s.q(R,v if v2 is None else v+(v2-v)*(y-y0)/max(1,y1-y0),x,y))
    def ring(s,cx,cy,a,b,t,w,R,part=0,base=.6):
        ct,st=math.cos(t),math.sin(t)
        for x,y in s.area(cx-a-2,cy-a-2,cx+a+2,cy+a+2):
            dx,dy=x-cx,y-cy; u,q=dx*ct+dy*st,-dx*st+dy*ct
            if part*q<0: continue
            e=math.hypot(u/a,q/b); gr=math.hypot(u/a/a,q/b/b)/max(e,1e-6)
            if abs(e-1)/max(gr,1e-6)<w: s.put(x,y,s.q(R,base-.35*u/a,x,y))
    def curve(s,P,w0,w1,R,v0,v1):
        n=90
        for i in range(n+1):
            t=i/n; Q=[p for p in P]
            while len(Q)>1: Q=[(Q[j][0]*(1-t)+Q[j+1][0]*t,Q[j][1]*(1-t)+Q[j+1][1]*t) for j in range(len(Q)-1)]
            r=w0+(w1-w0)*t; cx,cy=Q[0]
            for x,y in s.area(cx-r-1,cy-r-1,cx+r+1,cy+r+1):
                if math.hypot(x-cx,y-cy)<=r: s.put(x,y,s.q(R,v0+(v1-v0)*t-.12*((x-cx)+(y-cy))/(r+.5),x,y))
    def spark(s,x,y,n,R=None):
        R=R or s.B; s.glow(x,y,n*2.2+2,R,.8)
        for i in range(-n,n+1):
            c=R[6] if abs(i)<=n/3 else R[5] if abs(i)<n*.7 else R[4]
            s.put(x+i,y,c); s.put(x,y+i,c)
        if n>3:
            for a in(-1,1):
                for b in(-1,1): s.put(x+a,y+b,R[5])
    def dust(s,seed,n,r0=24,r1=29):
        r=random.Random(seed)
        for _ in range(n):
            a=r.random()*6.28; d=r0+r.random()*(r1-r0); x,y=round(32+math.cos(a)*d),round(32+math.sin(a)*d)
            if (x,y) not in s.p: s.put(x,y,r.choice([s.A[4],s.B[4],s.B[5],CREAM]))
    def img(s):
        im=Image.new("RGBA",(N,N)); solid=set(s.p)
        for (x,y),(r,g,b,a) in s.g.items(): im.putpixel((x,y),(r,g,b,round(a*255)))
        for x,y in solid:     # 덩어리에만 남색 외곽선
            if sum((x+a,y+b) in solid for a in(-1,0,1) for b in(-1,0,1))<5: continue
            for a,b in((1,0),(-1,0),(0,1),(0,-1)):
                k=(x+a,y+b)
                if k not in solid and 0<=k[0]<N and 0<=k[1]<N: im.putpixel(k,(*OUT,255))
        for k,c in s.p.items(): im.putpixel(k,(*c,255))
        return im
W=lambda x,y,f=1:math.sin(x*f+1.7*math.sin(y*f*.8))*math.cos(y*f*1.2+math.sin(x*f*.7))
def star4(c,cx,cy,r,k,R):      # 면이 나뉜 별
    for i in range(4):
        a=i*math.pi/2-math.pi/2; T=(cx+math.cos(a)*r,cy+math.sin(a)*r)
        for sd,v in((-1,0),(1,1)):
            b=a+sd*math.pi/4; I=(cx+math.cos(b)*r*k,cy+math.sin(b)*r*k)
            nx=math.cos(a+sd*.6)*-.6+math.sin(a+sd*.6)*-.7
            c.poly([(cx,cy),T,I],R,.5+.36*nx)
def i0(c):  # 별의 씨앗
    c.glow(32,32,30,c.A); c.ring(32,33,27,9,-.35,1.1,c.B,-1); star4(c,32,32,25,.4,c.A); star4(c,32,32,12,.55,c.B); c.ball(32,32,4,c.G); c.ring(32,33,27,9,-.35,1.1,c.B,1); c.spark(50,14,3); c.dust(1,9)
def i1(c):  # 수정 군락
    c.glow(32,34,29,c.A)
    def cr(x,y,w,h,t,R):
        f=lambda a,b:(x+a*math.cos(t)-b*math.sin(t),y+a*math.sin(t)+b*math.cos(t))
        c.poly([f(0,-h),f(-w,-h+w*1.5),f(-w,0),f(-w*.25,2),f(-w*.25,-h+w*1.9)],R,.88,.5); c.poly([f(0,-h),f(-w*.25,-h+w*1.9),f(-w*.25,2),f(w*.45,2),f(w*.45,-h+w*1.8)],R,.66,.32); c.poly([f(0,-h),f(w*.45,-h+w*1.8),f(w*.45,2),f(w,0),f(w,-h+w*1.5)],R,.42,.15)
    cr(23,48,6,24,-.45,c.B); cr(43,48,6,22,.5,c.B); cr(32,50,9,42,0,c.A); cr(22,51,4.5,14,-.75,c.A); cr(42,51,5,16,.2,c.A)
    c.curve([(12,51),(32,58),(52,51)],3,3,c.A,.3,.12); c.spark(27,18,4); c.spark(47,25,2); c.dust(2,8)
def i2(c):  # 혜성
    c.glow(22,42,22,c.B)
    c.curve([(22,42),(40,36),(58,8)],11.5,1,c.A,.34,.2); c.curve([(20,40),(36,30),(52,9)],7,.8,c.A,.6,.36); c.curve([(21,41),(38,33),(55,10)],4.5,.6,c.B,.8,.45)
    for x,y in((46,8),(50,30),(57,19),(44,38),(41,14),(60,14)): c.put(x,y,c.B[5]); c.put(x+1,y,c.B[4])
    c.ball(21,43,12,c.A,lambda x,y,z:.1*W(x*4,y*4)); c.ball(18,40,5,c.B,amb=.5); c.spark(14,18,3); c.spark(46,50,2); c.dust(3,7)
def i3(c):  # 달의 요람
    c.glow(32,32,30,c.A); c.ball(30,32,25,c.A,lambda x,y,z:.09*W(x*5,y*5),clip=lambda x,y:math.hypot(x-40,y-26)>19)
    for x,y,r in((14,36,3),(21,47,2.4),(32,52,2)): c.ball(x,y,r,c.A,lambda a,b,z:-.2+.5*(a+b)*.5,bounce=c.A)
    c.curve([(41,9),(41,13),(41,18)],.5,.5,c.B,.7,.7); star4(c,41,28,11,.45,c.G); c.ball(41,28,2.5,c.B,amb=.6); c.spark(54,42,3); c.spark(25,10,2); c.dust(4,7)
def i4(c):  # 고리 행성
    c.glow(32,32,30,c.A)
    for a,w,R in((29,1.8,c.B),(25,1.3,c.G)): c.ring(32,32,a,a*.3,-.38,w,R,-1,.5)
    c.ball(32,32,18,c.A,lambda x,y,z:.14*math.sin((y*1+x*.4)*11+W(x*2,y*2)))
    for a,w,R in((29,1.8,c.B),(25,1.3,c.G)): c.ring(32,32,a,a*.3,-.38,w,R,1,.68)
    c.ball(52,13,4,c.B,bounce=c.A); c.spark(13,14,3); c.dust(5,7)
def i5(c):  # 소용돌이 은하
    c.glow(32,32,31,c.A)
    for x,y in c.area(3,3,60,60):
        dx,dy=x-32,y-32; u=dx*.9+dy*.42; q=(-dx*.42+dy*.9)*1.75; r=math.hypot(u,q)
        if r<29:
            a=math.atan2(q,u); arm=math.cos(2*a-r*.36+.4*W(x*.3,y*.3)); v=(1-r/29)*.75+arm*.3
            if v>.27: c.put(x,y,c.q(c.B if arm>.72 and r>9 else c.A,v+.05,x,y,.9))
    c.ball(32,32,6,c.G,amb=.45,bounce=c.G); c.spark(32,32,9,c.G); c.spark(51,17,2); c.spark(12,45,2); c.dust(6,8)
def i6(c):  # 일식
    c.glow(32,32,31,c.G)
    for i in range(16):
        a=i*math.pi/8; L=29 if i%4==0 else 25 if i%2==0 else 22
        c.poly([(32+math.cos(a)*L,32+math.sin(a)*L),(32+math.cos(a+.16)*18,32+math.sin(a+.16)*18),(32+math.cos(a-.16)*18,32+math.sin(a-.16)*18)],c.G if i%2==0 else c.B,.72)
    c.ball(32,32,20,c.G,amb=.6,bounce=c.G); c.ball(33,33,17,c.A,lambda x,y,z:-.34+.08*W(x*5,y*5)); c.spark(19,19,5,c.G); c.dust(7,6)
def i7(c):  # 성운 나비
    c.glow(32,30,30,c.A)
    for s in(-1,1):
        f=lambda x,y:(32+s*x,y)
        c.poly([f(2,30),f(6,18),f(14,9),f(24,8),f(27,15),f(25,25),f(17,32),f(5,34)],c.A,.82 if s<0 else .66,.34); c.poly([f(2,33),f(14,34),f(21,40),f(19,50),f(12,54),f(6,46)],c.B,.68 if s<0 else .54,.3)
        c.poly([f(6,28),f(13,15),f(22,12),f(22,20),f(15,28)],c.B,.85,.5); c.ball(32+s*18,17,3,c.G,amb=.45,bounce=c.G); c.ball(32+s*13,42,2.6,c.A,amb=.5); c.curve([f(1,20),f(3,11),f(9,6)],.6,.6,c.G,.6,.8)
        for x,y in((25,23),(20,29),(17,49)): c.put(32+s*x,y,CREAM)
    c.curve([(32,20),(32,32),(32,45)],2.6,.8,c.A,.3,.14); c.ball(32,21,2.6,c.G); c.spark(52,50,3); c.spark(11,52,2); c.dust(8,5)
def i8(c):  # 차원의 문
    c.glow(32,32,30,c.B); e=lambda x,y,a,b:((x-32)/a)**2+((y-32)/b)**2
    for x,y in c.area(8,3,56,61):
        d=e(x,y,19,28)
        if d<1:
            if d>.72: c.put(x,y,c.q(c.A,.62-.02*(x-32)-.012*(y-32)+.1*math.sin(math.atan2(y-32,x-32)*14),x,y))
            elif d>.6: c.put(x,y,c.q(c.B,.9-.01*(x-32),x,y))
            else:
                n=W(x*.22,y*.16); c.put(x,y,c.q(c.B if n>.35 else c.A,.12+.3*max(0,n)+.3*(d/.6)**3,x,y,1))
    for x,y in((27,20),(37,28),(25,36),(34,45),(39,38)): c.put(x,y,CREAM)
    c.spark(31,31,5); 
    for x,y in((32,4),(32,60),(13,32),(51,32)): star4(c,x,y,4,.5,c.G)
    c.dust(9,7)
def i9(c):  # 초신성 연꽃
    c.glow(32,34,31,c.A)
    def pet(a,L,w,R,v):
        f=lambda u,q:(32+math.cos(a)*u-math.sin(a)*q,40+math.sin(a)*u+math.cos(a)*q)
        c.poly([f(2,0),f(L*.45,-w),f(L*.8,-w*.6),f(L,0)],R,v+.16,v-.12); c.poly([f(2,0),f(L*.45,w),f(L*.8,w*.6),f(L,0)],R,v-.06,v-.26)
    for a in(-2.95,-2.5,-.64,-.19): pet(a,27,6,c.A,.5)
    for a in(-2.2,-.94): pet(a,30,7,c.A,.66)
    for a in(-1.9,-1.24): pet(a,30,6.5,c.B,.66)
    pet(-1.57,34,8,c.A,.8); pet(-2.35,17,5,c.B,.74); pet(-.8,17,5,c.B,.6)
    c.ball(32,38,5.5,c.G,amb=.45,bounce=c.G); c.ring(32,50,25,6,0,.9,c.B,1,.55); c.ring(32,49,17,4,0,.8,c.A,1,.6); c.spark(32,30,5,c.G); c.spark(12,16,2); c.spark(53,18,3)
def isle(c,y=40,w=22):
    c.poly([(32-w,y),(32+w,y),(32+w*.62,y+7),(32+w*.3,y+10),(36,y+19),(29,y+13),(32-w*.4,y+12),(32-w*.7,y+6)],c.A,.5,.1); c.poly([(32-w,y),(28,y),(29,y+12),(32-w*.4,y+11),(32-w*.7,y+6)],c.A,.64,.3)
    for x,yy in c.area(32-w,y-3,32+w,y+3):
        if ((x-32)/w)**2+((yy-y)/3.4)**2<=1 or(abs(x-32)<w-2 and yy<y+3+W(x*1.3,0)*1.5 and yy>y): c.put(x,yy,c.q(c.B,.72-.011*(x-32)-.04*(yy-y),x,yy))
def i10(c): # 별나무 섬
    c.glow(30,24,27,c.A); isle(c); c.curve([(33,40),(30,32),(32,22)],2.4,1.4,c.G,.35,.45); c.curve([(32,31),(38,28),(41,23)],1.3,.8,c.G,.3,.4)
    for x,y,r in((43,22,7),(21,24,8.5),(38,15,9),(28,14,10.5)): c.ball(x,y,r,c.A,lambda a,b,z:.1*W(a*5,b*5))
    for x,y in((24,11),(34,17),(19,24),(42,20),(29,21)): c.put(x,y,CREAM); c.put(x+1,y,c.G[5])
    c.spark(52,36,2); c.spark(10,14,3); c.dust(10,5)
def i11(c): # 별을 담은 유리구
    c.glow(32,28,30,c.B); c.ball(32,28,22,c.A,lambda x,y,z:-.3+.12*W(x*4,y*4)+(.12 if y>.4 else 0))
    c.poly([(14,36),(22,29),(27,34),(35,27),(43,35),(50,36),(44,45),(32,49),(20,45)],c.B,.6,.28); star4(c,32,20,9,.45,c.G); c.ball(32,20,2,c.G,amb=.6)
    c.curve([(14,25),(16,14),(26,9)],1.4,.6,c.B,.95,.9); c.ring(32,28,22,22,0,.8,c.B,0,.62)
    c.poly([(17,47),(47,47),(51,56),(13,56)],c.G,.7,.3); c.poly([(13,56),(51,56),(49,60),(15,60)],c.G,.36); c.spark(50,12,3)
def i12(c): # 소행성 등대
    c.glow(32,14,26,c.G); 
    for x,y in c.area(2,3,61,25):
        d=abs(x-32); h=2+d*.24
        if d>4 and abs(y-13.5)<h:
            a=(1-d/31)*(1-.45*abs(y-13.5)/h)*.95; a=int(a*6+BAY[(y&3)*4+(x&3)]/16)/6
            if a>0: c.g[(x,y)]=(*c.G[5 if abs(y-13.5)<h*.4 else 4],a)
    c.ball(32,56,19,c.A,lambda x,y,z:.12*W(x*6,y*6),clip=lambda x,y:y<61); c.poly([(27,19),(37,19),(40,42),(24,42)],c.B,.6); c.poly([(27,19),(31,19),(30,42),(24,42)],c.B,.86)
    for y in(24,33): c.poly([(26.5-(y-19)*.1,y),(37.5+(y-19)*.1,y),(38+(y-19)*.1,y+4),(26-(y-19)*.1,y+4)],c.A,.6)
    c.poly([(25,17),(39,17),(39,20),(25,20)],c.A,.45); c.poly([(28,10),(36,10),(36,17),(28,17)],c.G,.95); c.poly([(32,3),(39,10),(25,10)],c.A,.68); c.spark(32,14,6,c.G); c.dust(12,6)
def i13(c): # 우주 해파리
    c.glow(32,24,30,c.A)
    for i,x in enumerate((17,23,29,36,42,47)):
        s=1 if i%2 else -1; c.curve([(x,28),(x+s*8,38),(x-s*8,48),(x+s*3,60-abs(x-32)*.4)],1.7,.5,c.B if i%2 else c.A,.7,.3)
    c.ball(32,26,21,c.A,lambda x,y,z:.1*math.cos(x*9),clip=lambda x,y:y<30+2*math.sin(x*.9)); c.ball(32,23,10,c.B,amb=.3,clip=lambda x,y:y<29)
    for x,y in((20,20),(27,12),(40,16),(45,24),(33,20)): c.ball(x,y,1.3,c.G,amb=.7,bounce=c.G)
    c.spark(54,42,3); c.spark(10,46,2); c.dust(13,5)
def i14(c): # 은하 고래
    c.glow(30,34,30,c.A); c.curve([(44,36),(53,34),(54,20)],7,2,c.A,.36,.4); c.poly([(54,22),(43,13),(47,21)],c.A,.7); c.poly([(54,22),(62,12),(59,23)],c.A,.5)
    for x,y in c.area(3,18,52,54):
        dx,dy=(x-26)/23,(y-36)/(14 if y<36 else 13); d=dx*dx+dy*dy
        if d<1:
            z=math.sqrt(1-d); v=.12+.75*max(0,-.4*dx-.7*dy+.5*z); be=dy>.28+.12*dx
            if be: v=.55+.2*(-dx)+.16*(1 if int(y+x*.12)%3 else -1)
            c.put(x,y,c.q(c.B if be else c.A,v+.07*W(x*.4,y*.4),x,y))
    c.poly([(24,44),(34,45),(30,57),(23,54)],c.A,.58,.3); c.ball(12,36,2,c.A,lambda a,b,z:-.6); c.put(11,35,CREAM)
    for x,y in((20,27),(28,25),(34,30),(39,34),(26,32)): c.put(x,y,CREAM)
    c.curve([(20,22),(20,14),(14,9)],1,.6,c.B,.9,.7); c.curve([(20,22),(20,14),(27,8)],1,.6,c.B,.9,.7); c.spark(38,10,3,c.G); c.dust(14,5)
def i15(c): # 은하 모래시계
    c.glow(32,32,29,c.B); c.poly([(18,9),(46,9),(43,21),(34,32),(43,43),(46,55),(18,55),(21,43),(30,32),(21,21)],c.A,.2,.2)
    c.poly([(22,18),(42,18),(33,31),(31,31)],c.B,.8,.45); c.poly([(32,38),(43,51),(44,55),(20,55),(21,51)],c.G,.92,.5); c.curve([(32,30),(32,36),(32,42)],.9,.9,c.G,.9,.9)
    for a,b in(((18,10),(30,32)),((46,10),(34,32)),((30,32),(18,54)),((34,32),(46,54))): c.curve([a,(a[0]*.75+b[0]*.25,(a[1]+b[1])/2),b],.8,.8,c.B,.75,.6)
    for y in(5,54): c.poly([(13,y),(51,y),(51,y+5),(13,y+5)],c.G,.72,.4); c.poly([(13,y),(51,y),(51,y+1.5),(13,y+1.5)],c.G,.95)
    for x in(15,48): c.curve([(x,10),(x,32),(x,54)],1.2,1.2,c.G,.6,.35)
    c.spark(25,15,2); c.spark(55,24,3); c.dust(15,5)
def i16(c): # 블랙홀
    c.glow(32,32,31,c.G); c.ring(32,32,25,8,-.3,3.4,c.A,-1,.5); c.ring(32,32,22,6.5,-.3,1.8,c.G,-1,.7); c.ring(32,31,15.5,15.5,0,1.5,c.B,0,.7); c.ring(32,31,14,14,0,1,c.G,0,.85)
    for x,y in c.area(17,16,47,46):
        if math.hypot(x-32,y-31)<13: c.put(x,y,OUT)
    c.ring(32,32,25,8,-.3,3.4,c.A,1,.52); c.ring(32,32,23.5,7.4,-.3,2,c.G,1,.62); c.ring(32,32,22,6.6,-.3,.8,c.G,1,.95); c.spark(11,47,3,c.G); c.spark(52,12,2); c.dust(16,6)
def i17(c): # 바다 행성과 달
    c.glow(30,34,30,c.A)
    def t(x,y,z):
        n=W(x*3.2+1,y*3.2)+.5*W(x*7,y*7+2)
        return (c.B,.12) if n>.28 else (c.A,.16*math.sin(y*9+W(x*3,y*3)*2)*.4)
    c.ball(29,35,23,c.A,t); c.ball(50,14,7,c.G,lambda x,y,z:.1*W(x*5,y*5),bounce=c.A); c.curve([(9,28),(26,22),(42,27)],1.3,.6,c.B,.98,.9); c.curve([(16,44),(30,48),(45,42)],1.2,.5,c.B,.85,.6); c.spark(12,10,3); c.dust(17,5)
def i18(c): # 천구의
    c.glow(32,30,30,c.B)
    for t,R in((.5,c.G),(-.6,c.A),(1.57,c.B)): c.ring(32,29,25,8,t,1.5,R,-1,.45)
    c.ball(32,29,9,c.A,amb=.25); c.spark(30,27,4,c.G)
    for t,R in((.5,c.G),(-.6,c.A),(1.57,c.B)): c.ring(32,29,25,8,t,1.5,R,1,.75)
    c.ring(32,29,26,26,0,1.4,c.G,0,.6); c.poly([(29,55),(35,55),(43,61),(21,61)],c.G,.7,.35); c.dust(18,4)
def i19(c): # 별의 성채
    c.glow(32,24,30,c.A); isle(c,43,24)
    def tw(x,w,y,h,R):
        c.poly([(x-w,y),(x+w,y),(x+w,h),(x-w,h)],R,.42); c.poly([(x-w,y),(x-w*.1,y),(x-w*.1,h),(x-w,h)],R,.72); c.poly([(x,y-w*2.6),(x+w+1.5,y),(x-w-1.5,y)],c.B,.48); c.poly([(x,y-w*2.6),(x,y),(x-w-1.5,y)],c.B,.8)
        c.poly([(x-1,y+5),(x+1.6,y+5),(x+1.6,y+9),(x-1,y+9)],c.G,.95)
    tw(17,3.6,30,43,c.A); tw(47,3.6,28,43,c.A); tw(25,4.4,24,43,c.A); tw(40,4,25,43,c.A); tw(32,5.6,19,43,c.A); c.poly([(29.5,36),(35,36),(35,43),(29.5,43)],c.G,.85); c.spark(32,4,3,c.G); c.spark(54,12,2); c.spark(9,18,2)
