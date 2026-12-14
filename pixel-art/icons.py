# 시설 19종(0~18), 던전 11종(19~29), 룬 9종(30~38), 보석 5종(39~43), 골드 44, 광석 45, 의뢰서 46, 자물쇠 47 (64px, 8열)
from pixkit import *
import weapons as X
from weapons import IRON,DARK,LEATH,WOOD,BONE,FIRE,CREAMR,F
P=lambda c,p,R,a,b=None: c.poly(p,R,a,a if b is None else b)
def anvil(c,x,y,k=1,R=IRON):
    q=lambda pts:[(x+a*k,y+b*k) for a,b in pts]
    P(c,q([(-25,-9),(-10,-12),(22,-12),(22,-3),(8,-1),(-9,-1),(-18,-4)]),R,.72,.42); P(c,q([(-25,-9),(-10,-12),(22,-12),(22,-9.5),(-12,-9.5)]),R,1,.9)
    P(c,q([(-8,-1),(9,-1),(6,9),(-5,9)]),R,.5,.3); P(c,q([(-5,9),(6,9),(16,15),(16,19),(-15,19),(-15,15)]),R,.6,.25); P(c,q([(-8,-1),(-4,-1),(-2,9),(-5,9)]),R,.75,.6)
def fire(c,x,y,h,w,R=FIRE,core=None):
    core=core or ramp("#ffd65a")
    P(c,[(x-w,y-h*.2),(x-w*.7,y-h*.55),(x-w*.35,y-h*.42),(x-w*.1,y-h),(x+w*.35,y-h*.55),(x+w*.6,y-h*.72),(x+w,y-h*.22),(x+w*.6,y),(x-w*.6,y)],R,.6,.85)
    P(c,[(x-w*.5,y-h*.15),(x-w*.2,y-h*.45),(x,y-h*.68),(x+w*.3,y-h*.35),(x+w*.5,y-h*.15),(x+w*.25,y),(x-w*.25,y)],core,.75,1)
def crystal(c,x,y,w,h,R,t=0):
    f=lambda a,b:(x+a*math.cos(t)-b*math.sin(t),y+a*math.sin(t)+b*math.cos(t))
    P(c,[f(0,-h),f(-w,-h+w*1.5),f(-w,0),f(-w*.2,2),f(-w*.2,-h+w*1.8)],R,.95,.6); P(c,[f(0,-h),f(-w*.2,-h+w*1.8),f(-w*.2,2),f(w,0),f(w,-h+w*1.5)],R,.55,.25)
def rot(c,fn,flip=False):     # 무기 그림을 좌우로 뒤집어 겹치기
    k=dict(c.p); c.p={}; fn(c); q=c.p; c.p=k
    for (x,y),v in q.items(): c.p[(63-x if flip else x,y)]=v
def u_hammer(c): c.glow(34,28,28,c.A); X.w4(c); c.spark(50,10,5,c.G)
def u_anvil(c): c.glow(32,32,29,c.B); anvil(c,33,36,1.12); c.poly([(16,18),(44,18),(44,23),(16,23)],FIRE,1,.8); c.spark(30,15,6,c.G)
def u_bellows(c):
    c.glow(50,44,20,FIRE); P(c,[(6,12),(12,8),(44,30),(40,38)],WOOD,.9,.6); P(c,[(8,20),(40,38),(44,44),(20,50),(8,42)],LEATH,.6,.3); P(c,[(8,42),(20,50),(44,44),(42,50),(20,58),(6,50)],WOOD,.6,.35)
    for i in range(4): c.curve([(10+i*7,22+i*4),(13+i*7,34+i*3),(13+i*7,46)],.6,.6,LEATH,.12,.12)
    P(c,[(40,34),(52,42),(52,46),(42,48)],c.G,.8,.4); [c.curve([(53,44),(57,44+d),(62,44+d*2)],1.2,.5,FIRE,1,.7) for d in(-3,0,3)]
def u_magnet(c):
    c.glow(32,24,28,c.A); c.ring(32,24,15,15,0,5.4,c.A,-1,.65); [P(c,[(x-5.4,23),(x+5.4,23),(x+5.4,34),(x-5.4,34)],c.A,.6 if x<32 else .42) or P(c,[(x-5.4,34),(x+5.4,34),(x+5.4,41),(x-5.4,41)],IRON,.95) for x in(17,47)]
    crystal(c,32,58,5,18,c.B); crystal(c,24,59,3.4,11,c.B,-.4); crystal(c,41,59,3.4,11,c.B,.4)
def u_quench(c):
    c.glow(34,26,28,c.B); k=lambda q:X.blade(q,26,70,5,FIRE,10,ramp("#ffd65a")); rot(c,k,True); P(c,[(10,36),(54,36),(50,58),(14,58)],WOOD,.65,.3); [P(c,[(11,y),(53,y),(52.5,y+3),(11.5,y+3)],IRON,.8,.5) for y in(40,52)]
    for x,y in c.area(10,32,54,40):
        if ((x-32)/22)**2+((y-36)/3.6)**2<1: c.put(x,y,c.q(c.B,.6+.2*W(x*.5,y),x,y))
    [c.curve([(x,32),(x-5,24),(x+3,16),(x-2,8)],2.2,.8,CREAMR,.7,.95) for x in(18,47)]
def u_bless(c): c.glow(32,36,30,FIRE); fire(c,32,58,48,19); star4(c,32,42,11,.4,CREAMR); c.spark(50,12,4,c.G); c.spark(13,20,3,c.G)
def u_crit(c): c.glow(32,32,31,FIRE); [c.poly([(32+math.cos(a)*(30 if i%2 else 21),32+math.sin(a)*(30 if i%2 else 21)),(32+math.cos(a+.3)*10,32+math.sin(a+.3)*10),(32+math.cos(a-.3)*10,32+math.sin(a-.3)*10)],FIRE if i%2 else c.G,.75) for i,a in enumerate([k*.5236 for k in range(12)])]; c.ball(32,32,10,c.G,amb=.7,bounce=c.G); c.spark(32,32,8,CREAMR)
def u_book(c):
    c.glow(32,30,30,c.A); P(c,[(6,18),(31,24),(31,56),(6,48)],c.A,.6,.3); P(c,[(58,18),(33,24),(33,56),(58,48)],c.A,.4,.2); P(c,[(9,13),(31,20),(31,51),(9,44)],BONE,.95,.75); P(c,[(55,13),(33,20),(33,51),(55,44)],BONE,.75,.6)
    for i in range(4): c.curve([(13,21+i*6),(20,23+i*6),(27,25+i*6)],.6,.6,LEATH,.35,.35)
    star4(c,44,31,8,.4,c.A); c.spark(32,10,6,c.G)
def u_destiny(c): c.glow(32,32,31,c.A); c.ring(32,32,28,10,-.5,1.3,c.G,-1,.6); star4(c,32,32,24,.38,c.A); star4(c,32,32,11,.6,c.G); c.ring(32,32,28,10,-.5,1.3,c.G,1,.9); c.ball(8,45,3,c.B); c.ball(56,19,3,c.B); c.dust(2,10)
def u_tongs(c):
    c.glow(44,16,20,FIRE); c.curve([(8,58),(26,38),(40,24)],2.2,2,IRON,.7,.5); c.curve([(20,60),(30,40),(36,18)],2.2,2,IRON,.5,.8); c.ball(30,38,3.4,c.G); P(c,[(34,12),(48,6),(58,16),(45,24)],FIRE,1,.7); P(c,[(34,12),(45,24),(44,29),(33,17)],FIRE,.5,.35); P(c,[(45,24),(58,16),(57,21),(44,29)],FIRE,.65,.4); c.spark(54,34,3,c.G); c.spark(24,10,3,c.G)
def u_guard(c): c.glow(32,32,29,c.B); P(c,[(32,4),(54,11),(52,36),(32,60),(12,36),(10,11)],c.G,.85,.4); P(c,[(32,9),(49,14.5),(47.5,34),(32,54),(16.5,34),(15,14.5)],c.A,.75,.35); P(c,[(32,9),(49,14.5),(47.5,34),(32,54)],c.A,.45,.2); anvil(c,33,29,.62,CREAMR); c.spark(18,13,4)
def u_flask(c): c.glow(32,38,28,c.A); c.ball(32,41,18,c.A,lambda x,y,z:-.45 if y<-.15 else .16); P(c,[(27,10),(37,10),(37,27),(27,27)],c.B,.6,.3); P(c,[(24,9),(40,9),(40,13),(24,13)],c.G,.9,.6); c.ring(32,38,16,3,0,1,c.A,0,1); star4(c,32,46,8,.4,c.G); [c.ball(x,y,1.6,c.B,amb=.7) for x,y in((24,46),(40,44),(32,31),(34,20))]; c.curve([(20,34),(18,42),(23,50)],1.5,.8,CREAMR,1,.9)
def u_twin(c): c.glow(32,28,30,c.A); rot(c,X.w4,True); rot(c,X.w4); c.spark(32,22,7,c.G)
def u_bounty(c):
    c.glow(32,32,30,c.A)
    for s in(-1,1):
        for i in range(5): P(c,[(32+s*6,30+i*2),(32+s*(29-i*3),10+i*8),(32+s*(26-i*3),17+i*8),(32+s*8,38+i)],CREAMR,(.95 if s<0 else .72)-i*.07)
    crystal(c,32,56,8,44,c.A); c.ring(32,8,9,2.6,0,1.1,c.G,0,.9)
def u_mask(c):
    c.glow(32,34,29,FIRE); [c.curve([(32+s*13,24),(32+s*27,22),(32+s*25,4)],4.4,.8,BONE,.5,.95) for s in(-1,1)]; P(c,[(14,20),(32,14),(50,20),(48,42),(32,60),(16,42)],c.A,.8,.35); P(c,[(32,14),(50,20),(48,42),(32,60)],c.A,.45,.2)
    [P(c,[(32-s*4,34),(32-s*14,27),(32-s*13,35)],ramp("#ffd65a"),1) for s in(-1,1)]; P(c,[(22,44),(42,44),(38,50),(26,50)],DARK,.05); [P(c,[(x,44),(x+4,44),(x+2,49)],BONE,1) for x in(23,30,37)]; fire(c,32,18,16,7)
def u_heart(c): c.glow(32,32,30,c.A); [c.ball(x,24,13.5,c.A,amb=.2) for x in(44,21)]; P(c,[(9,28),(55,28),(32,58)],c.A,.6,.25); c.ball(26,28,14,c.A,amb=.22); fire(c,33,50,27,9,c.G); c.spark(18,17,4,CREAMR)
def u_boot(c):
    c.glow(30,34,29,c.A); P(c,[(22,8),(40,8),(41,36),(58,46),(58,54),(20,54),(21,30)],LEATH,.85,.4); P(c,[(20,54),(58,54),(58,58),(20,58)],c.G,.9,.6); P(c,[(20,8),(42,8),(42,15),(20,15)],c.G,.95,.6); [P(c,[(26,28+i*5),(2+i*4,10+i*9),(5+i*4,20+i*8),(27,34+i*4)],CREAMR,.98-i*.1) for i in range(4)]; c.ball(34,26,3.2,c.A,amb=.4)
def u_aura(c): c.glow(32,30,31,c.G); [c.poly([(32+math.cos(a)*(28 if i%2 else 22),34+math.sin(a)*(28 if i%2 else 22)),(32+math.cos(a+.22)*15,34+math.sin(a+.22)*15),(32+math.cos(a-.22)*15,34+math.sin(a-.22)*15)],c.G,.8 if i%2 else .55) for i,a in enumerate([k*.3927 for k in range(16)])]; c.ball(32,34,15,c.G,amb=.35,bounce=c.A); P(c,[(18,38),(16,24),(25,31),(32,20),(39,31),(48,24),(46,38)],c.A,.95,.6); [c.ball(x,y,2,c.B,amb=.5) for x,y in((16,24),(32,20),(48,24))]
def u_infinity(c):
    c.glow(32,32,31,c.A)
    for k,(w,R,b) in enumerate(((5.2,c.A,.5),(2.2,c.B,.9))):
        for i in range(260):
            a=i/260*6.283; d=1+math.sin(a)**2; x,y=32+27*math.cos(a)/d,32+27*math.sin(a)*math.cos(a)/d
            for px,py in c.area(x-w,y-w,x+w,y+w):
                if math.hypot(px-x,py-y)<w*.5+.4: c.put(px,py,c.q(R,b-.12*((px-x)+(py-y))/w+.15*math.cos(a),px,py))
    c.spark(32,32,9,c.G); c.dust(8,10)
# ---- 던전: 금테 두른 둥근 창 안의 풍경
def medal(c,sky,fn,rim=None):
    S=ramp(sky); keep=lambda x,y:math.hypot(x-32,y-32)<26.5
    for x,y in c.area(4,4,60,60):
        if keep(x,y): c.put(x,y,c.q(S,.75-.5*(y-6)/52+.1*W(x*.15,y*.3),x,y,.9))
    fn(); c.p={k:v for k,v in c.p.items() if keep(*k)}; c.ring(32,32,28,28,0,2.2,rim or c.G,0,.62); [c.ball(32+math.cos(a)*28,32+math.sin(a)*28,2.6,c.B,amb=.35) for a in(.785,2.356,3.927,5.498)]
def ground(c,y,R,amp=2):
    for x in range(4,61): P(c,[(x,y+amp*math.sin(x*.4)),(x+1,y+amp*math.sin(x*.4)),(x+1,62),(x,62)],R,.5,.15)
def d0(c): medal(c,"#e0a060",lambda:(P(c,[(4,50),(12,22),(24,12),(42,14),(54,26),(60,50)],DARK,.75,.35),P(c,[(21,50),(22,34),(32,26),(42,34),(43,50)],DARK,.02),ground(c,49,WOOD),[c.ball(x,39,1.8,ramp("#ffe45a"),amb=.8) for x in(28,36)],fire(c,14,50,13,4),fire(c,50,50,13,4)))
def d1(c): medal(c,"#7a8ab8",lambda:(c.ball(44,17,7,CREAMR,amb=.5),P(c,[(16,50),(16,26),(32,14),(48,26),(48,50)],IRON,.6,.3),P(c,[(25,50),(25,34),(32,28),(39,34),(39,50)],DARK,.03),ground(c,49,DARK),[P(c,[(x-4,50),(x-4,40),(x,36),(x+4,40),(x+4,50)],IRON,.8,.45) for x in(10,54)],c.ball(32,42,4.4,BONE,amb=.4),[c.put(x,42,OUT) for x in(30,31,33,34)]))
def d2(c): medal(c,"#b088e0",lambda:(P(c,[(18,52),(20,24),(27,16),(38,16),(45,24),(47,52)],IRON,.72,.3),P(c,[(8,50),(12,30),(20,26),(20,48)],IRON,.6,.3),P(c,[(56,50),(52,30),(44,26),(44,48)],IRON,.4,.2),[P(c,[(x-3,25),(x+3,25),(x+2,28),(x-2,28)],c.B,1) for x in(27,38)],crystal(c,32,46,4,12,c.A),ground(c,51,DARK)))
def d3(c): medal(c,"#f07a4a",lambda:(P(c,[(4,56),(24,20),(40,20),(60,56)],DARK,.6,.25),P(c,[(24,20),(40,20),(36,28),(38,44),(32,36),(29,46),(28,28)],FIRE,1,.7),c.glow(32,16,16,FIRE),c.curve([(44,22),(52,14),(44,10)],1.8,.8,DARK,.2,.2),P(c,[(40,12),(50,17),(60,9),(52,22)],DARK,.1),ground(c,53,DARK)))
def d4(c): medal(c,"#5a3a9a",lambda:(c.ring(32,32,9,20,.2,3,c.A,0,.8),P(c,[(32,9),(38,24),(36,40),(31,55),(27,38),(28,22)],CREAMR,1,.9),P(c,[(32,14),(35,26),(34,40),(31,49),(29,38),(30,24)],DARK,0),[crystal(c,x,y,2.4,8,c.A,.5) for x,y in((14,30),(50,24),(46,46),(16,48))]))
def d5(c): medal(c,"#7fc0f0",lambda:([c.ball(x,y,r,CREAMR,amb=.5) for x,y,r in((12,50,9),(26,53,9),(42,52,10),(54,48,8))],[P(c,[(x-w,y),(x+w,y),(x+w,48),(x-w,48)],CREAMR,.9,.6) or P(c,[(x,y-w*2.4),(x+w+1,y),(x-w-1,y)],c.G,.9,.6) for x,w,y in((20,4,30),(44,4,30),(32,6,24))],P(c,[(29,48),(29,40),(32,36),(35,40),(35,48)],c.B,.5)))
def d6(c): medal(c,"#3f9ac0",lambda:([c.put(x,y,c.q(c.A if math.cos(math.atan2(y-32,x-32)*2-math.hypot(x-32,y-32)*.42)>.1 else c.B,.95-math.hypot(x-32,y-32)/34,x,y)) for x,y in c.area(5,5,59,59)],c.ball(32,32,6,CREAMR,amb=.5),c.curve([(32,32),(32,30),(32,28)],.6,.6,DARK,0,0),c.curve([(32,32),(34,33),(35,34)],.6,.6,DARK,0,0)))
def d7(c): medal(c,"#2f3a7a",lambda:([c.put(x,y,CREAM) for x,y in((12,20),(20,12),(44,11),(52,24),(38,17),(15,34))],c.ring(32,30,24,8,-.3,1.4,c.B,-1,.8),anvil(c,33,36,.85,ramp("#8a9af0")),c.ring(32,30,24,8,-.3,1.4,c.B,1,.95),star4(c,33,18,8,.4,c.G)))
def d8(c): medal(c,"#5a2a6a",lambda:([P(c,[(x-w,y),(x,y-w*3),(x+w,y),(x+w,54),(x-w,54)],DARK,.7,.25) for x,w,y in((16,5,30),(48,5,30),(32,8,28))],c.ring(32,30,5,5,0,1.4,c.A,0,1),c.ball(32,30,3,c.A,amb=.8),P(c,[(28,54),(28,44),(32,39),(36,44),(36,54)],c.A,.95,.6)))
def d9(c): medal(c,"#8a2a3a",lambda:(c.ball(32,32,15,FIRE,lambda x,y,z:.2*W(x*5,y*5)),c.ball(32,32,7,ramp("#ffe08a"),amb=.8),[c.curve([(32+math.cos(a)*14,32+math.sin(a)*14),(32+math.cos(a+.5)*22,32+math.sin(a+.5)*22),(32+math.cos(a+1.1)*25,32+math.sin(a+1.1)*25)],2,.6,c.G,.9,.5) for a in(0,1.05,2.1,3.14,4.2,5.24)]))
def d10(c): medal(c,"#6a3ab0",lambda:(P(c,[(18,54),(18,18),(24,10),(40,10),(46,18),(46,54)],c.G,.7,.3),P(c,[(23,44),(23,20),(27,15),(37,15),(41,20),(41,44)],c.A,.6,.35),P(c,[(12,44),(52,44),(52,54),(12,54)],c.G,.9,.5),P(c,[(22,32),(21,22),(27,27),(32,19),(37,27),(43,22),(42,32)],ramp("#ffd65a"),1,.8),c.ring(32,30,23,7,-.2,1.1,c.B,1,.95)))
# ---- 룬: 갈라진 돌판에 새긴 빛나는 문양
GL=[[[(32,16),(22,32),(32,30),(30,48),(42,30),(33,32),(38,20)]],[[(20,46),(32,18),(44,46)],[(25,38),(39,38)],[(22,50),(42,50)]],[[(20,24),(26,20),(32,24),(38,28),(44,24)],[(20,34),(26,30),(32,34),(38,38),(44,34)],[(20,44),(26,40),(32,44),(38,48),(44,44)]],[[(38,14),(24,34),(34,33),(26,52)]],[[(32,16),(44,24),(44,40),(32,48),(20,40),(20,24),(32,16)],[(32,26),(37,32),(32,38),(27,32),(32,26)]],[[(32,14),(32,50)],[(20,24),(32,34),(44,24)],[(20,42),(32,32),(44,42)]],[[(22,32),(26,24),(34,28),(38,36),(32,40),(26,34),(30,22),(42,24),(46,36),(36,48),(22,46)]],[[(32,12),(40,28),(32,50),(24,28),(32,12)],[(18,20),(46,20)],[(20,44),(44,44)]],[[(18,40),(18,20),(26,30),(32,16),(38,30),(46,20),(46,40),(18,40)],[(22,48),(42,48)]]]
def rune(c,i):
    k=min(4,i//2); c.glow(32,32,26+k,c.A,.5+k*.15); S=ramp(["#8a7f90","#8a7f90","#7a8aa0","#6f7aa8","#5a4a78","#9a7a58","#8a4a70","#4a6a98","#b08a4a"][i])
    P(c,[(17,10),(30,5),(47,9),(53,22),(51,48),(42,58),(22,59),(12,48),(11,24)],S,.62,.3); P(c,[(17,10),(30,5),(47,9),(44,13),(30,10),(20,14),(15,26),(15,46),(12,48),(11,24)],S,.92,.7); P(c,[(42,58),(22,59),(12,48),(16,48),(24,55),(41,54),(48,46),(49,24),(53,22),(51,48)],S,.2,.1)
    for w,v,R in((2.3,.35,c.A),(1.1,1,c.A)):
        for q in GL[i]:
            for a,b in zip(q,q[1:]): c.curve([a,((a[0]+b[0])/2,(a[1]+b[1])/2),b],w,w,R,v,v)
    if i>4: c.spark(46,12,3+(i>6)*2,c.A)
    if i>6: c.dust(i,12,27,30)
# ---- 보석: 모양이 모두 다르다
def facet(c,pts,k=.5):
    cx=sum(p[0] for p in pts)/len(pts); cy=sum(p[1] for p in pts)/len(pts); n=len(pts); I=[(cx+(x-cx)*k,cy+(y-cy)*k) for x,y in pts]
    for i in range(n): a,b=pts[i],pts[(i+1)%n]; mx,my=(a[0]+b[0])/2-cx,(a[1]+b[1])/2-cy; P(c,[a,b,I[(i+1)%n],I[i]],c.A,.5-.42*(mx*.55+my*.75)/math.hypot(mx,my))
    P(c,I,c.A,.88,.6)
poly=lambda n,r,t=0,sy=1:[(32+math.cos(t+i*6.2832/n)*r,33+math.sin(t+i*6.2832/n)*r*sy) for i in range(n)]
def g(c,pts,k=.5): c.glow(32,33,30,c.A); facet(c,pts,k); c.spark(22,18,5,CREAMR); c.spark(47,50,2,c.A)
IC=[(u_hammer,"#e8a040"),(u_anvil,"#8a9ac0"),(u_bellows,"#f07a30"),(u_magnet,"#e04a4a","#5ad8f0"),(u_quench,"#5aa8d8","#5ac0f0"),(u_bless,"#ff9a40"),(u_crit,"#ffb040"),(u_book,"#a05ad8"),(u_destiny,"#5a9af0"),(u_tongs,"#e8a040"),(u_guard,"#4a8ac8"),(u_flask,"#b060e8"),(u_twin,"#f0a040"),(u_bounty,"#4ad0f0"),(u_mask,"#c83a3a"),(u_heart,"#e83a50"),(u_boot,"#4ac0a0"),(u_aura,"#e84a70"),(u_infinity,"#b050f0"),
(d0,"#c87a3a"),(d1,"#7a8ab8"),(d2,"#a860f0"),(d3,"#f06030"),(d4,"#a050f0"),(d5,"#e8b84a","#5ab0f0"),(d6,"#3ab8d8","#2a4a9a"),(d7,"#8a9af0"),(d8,"#d050f0"),(d9,"#f05030"),(d10,"#8a40d0")]
IC+=[((lambda i:lambda c:rune(c,i))(i),k) for i,k in enumerate("#ff8a30 #9ad040 #40dcff #5a94ff #b468ff #ffb430 #ff5ab0 #50c4ff #ffd040".split())]
IC+=[(lambda c:g(c,poly(8,25,.3927)),"#f04545"),(lambda c:g(c,poly(6,26,0,.95)),"#4080f8"),(lambda c:g(c,[(21,8),(43,8),(51,17),(51,49),(43,58),(21,58),(13,49),(13,17)],.58),"#20c080"),(lambda c:g(c,[(32,5),(45,24),(50,40),(44,53),(32,59),(20,53),(14,40),(19,24)],.5),"#f8a820"),(lambda c:g(c,[(16,12),(48,12),(60,26),(32,60),(4,26)],.52),"#60e0ff")]
def gold(c): c.glow(32,34,29,c.G); [c.ball(x,y,12,c.G,amb=.2,bounce=c.G) or c.ring(x,y,8,8,0,.8,c.G,0,.4) for x,y in((19,46),(45,46),(32,44),(26,30))]; c.ball(36,24,14,c.G,amb=.42,bounce=c.G); c.ring(36,24,10,10,0,1,c.G,0,.35); anvil(c,37,23,.34,LEATH); c.spark(25,13,5,c.G)
def ore(c): c.glow(32,34,30,c.A); P(c,[(6,50),(16,40),(48,40),(58,50),(50,59),(14,59)],DARK,.6,.2); crystal(c,20,46,6,24,c.A,-.4); crystal(c,45,46,6,26,c.A,.42); crystal(c,32,48,9,42,c.A); c.spark(27,16,5,CREAMR)
def scroll(c): c.glow(32,32,28,c.G); P(c,[(14,10),(50,10),(48,54),(16,54)],BONE,.92,.7); [P(c,[(9,y),(55,y),(55,y+7),(9,y+7)],WOOD,.9,.4) or [c.ball(x,y+3.5,4,c.G) for x in(9,55)] for y in(5,52)]; [c.curve([(20,20+i*6),(30,20+i*6),(44-i*3,20+i*6)],.8,.8,LEATH,.35,.35) for i in range(4)]; c.ball(41,44,6,c.A,amb=.3); star4(c,41,44,4,.5,c.G)
def lock(c): c.glow(32,34,26,c.G); c.ring(32,24,12,14,0,2.8,IRON,0,.7); P(c,[(13,27),(51,27),(51,57),(13,57)],c.G,.9,.45); c.ball(32,39,4.4,DARK,lambda a,b,z:-.7); P(c,[(30,40),(34,40),(36,51),(28,51)],DARK,.02); c.spark(19,32,3,c.G)
IC+=[(gold,"#ffb83a"),(ore,"#30c8f0"),(scroll,"#e04a4a"),(lock,"#c0a060")]
if __name__=="__main__":
    sh=Image.new("RGBA",(N*8,N*6))
    for i,t in enumerate(IC): c=C(t[1],t[2] if len(t)>2 else "#7fe9dc"); t[0](c); sh.paste(c.img(),(i%8*N,i//8*N))
    sh.save("../pixel/icons.png",optimize=True); bg=Image.new("RGB",sh.size,hx("#2a1620")); bg.paste(sh,(0,0),sh); bg.resize((1536,1152),0).save("preview-icons.png")
