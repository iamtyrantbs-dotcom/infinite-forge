# 인피니트 포지 무기 25종 (64px). 자루는 왼쪽 아래, 날 끝은 오른쪽 위.
# u = 자루에서 날 끝으로 가는 거리(0~74), v = 왼쪽 위가 음수
from pixkit import *
R2=math.sqrt(.5)
def F(u,v): return (6+u*R2+v*R2, 58-u*R2+v*R2)
def P(c,pts,R,a,b=None): c.poly([F(*p) for p in pts],R,a,a if b is None else b)
def L(c,pts,w0,w1,R,a,b): c.curve([F(*p) for p in pts],w0,w1,R,a,b)
WOOD=ramp("#a5683f"); IRON=ramp("#9aa3b8"); DARK=ramp("#4a4560"); LEATH=ramp("#7a4038"); BONE=ramp("#e6d5b0"); FIRE=ramp("#ff7a2a")
def blade(c,u0,u1,w,R,tip=9,core=None,taper=.0):
    """왼쪽 위 면은 밝고 오른쪽 아래 면은 어두운 양날"""
    w2=w*(1-taper); P(c,[(u0,-w),(u1-tip,-w2),(u1,0),(u0,0)],R,.82,.74); P(c,[(u0,0),(u1,0),(u1-tip,w2),(u0,w)],R,.36,.46)
    L(c,[(u0,-w+.6),((u0+u1)/2,-w2*.98+.5),(u1-tip,-w2+.6)],.6,.6,R,1,1)
    if core: P(c,[(u0+1,-w*.3),(u1-tip,-w*.25),(u1-tip+3,0),(u1-tip,w*.25),(u0+1,w*.3)],core,.95,.7)
def grip(c,u1,R=LEATH,G=None,w=2):
    G=G or c.G; L(c,[(4,0),(u1/2,0),(u1,0)],w,w,R,.6,.5)
    for u in range(7,int(u1)-1,4): L(c,[(u,-w),(u+1,w)],.6,.6,G,.75,.4)
    c.ball(*F(3,0),3.4,G,amb=.2,bounce=G)
def guard(c,u,w,R,t=2,sweep=0):
    P(c,[(u-t,0),(u-t+sweep,-w),(u+t+sweep,-w),(u+t,0)],R,.9,.7); P(c,[(u-t,0),(u+t,0),(u+t+sweep,w),(u-t+sweep,w)],R,.5,.35)
    c.ball(*F(u+sweep,-w),2.2,R,amb=.3,bounce=R); c.ball(*F(u+sweep,w),2.2,R,bounce=R)
def shaft(c,u1,R=WOOD,w=1.6): L(c,[(1,0),(u1/2,0),(u1,0)],w,w,R,.62,.5)
def gem(c,u,v,r=3,R=None): R=R or c.B; c.ball(*F(u,v),r,R,amb=.4,bounce=R); x,y=F(u,v); c.put(int(x-1),int(y-1),CREAM)
def flame(c,u,v,h,R,d=1):     # 날에서 피어오르는 불꽃 혀
    P(c,[(u-3,v),(u+4,v),(u+h*.8,v+d*h),(u+h*.15,v+d*h*.5)],R,.95,.6)

def crescent(c,O,I,R,E,a=.9,b=.35):  # 바깥 곡선 O, 안쪽 곡선 I 사이를 채우고 안쪽에 날을 세운다
    z=lambda Q,t:tuple(Q[0][k]*(1-t)**2+2*Q[1][k]*t*(1-t)+Q[2][k]*t*t for k in(0,1)); T=[i/24 for i in range(25)]
    o=[z(O,t) for t in T]; n=[z(I,t) for t in T]; m=[(p[0]*.38+q[0]*.62,p[1]*.38+q[1]*.62) for p,q in zip(o,n)]
    for i in range(24): k=i/24; P(c,[o[i],o[i+1],m[i+1],m[i]],R,a-(a-b)*k*.6); P(c,[m[i],m[i+1],n[i+1],n[i]],E,1-.2*k)
    for i in range(0,24): L(c,[o[i],o[i+1]],.5,.5,R,1,1)
def hammer(c,R,Q,h=16):
    P(c,[(43,-h),(63,-h),(63,0),(43,0)],R,.88,.62); P(c,[(43,0),(63,0),(63,h),(43,h)],R,.5,.26)
    for s in(-1,1): P(c,[(41,s*h),(65,s*h),(65,s*(h-5)),(41,s*(h-5))],Q,.98 if s<0 else .6,.8 if s<0 else .4)
    L(c,[(43.5,-h+5),(43.5,h-5)],.6,.6,R,1,.7)
def w0(c): grip(c,20,WOOD,IRON); guard(c,22,6,IRON,1.6); blade(c,24,52,4.4,c.A,10); [c.ball(*F(u,v),r,ramp("#a5552e"),bounce=ramp("#a5552e")) for u,v,r in((30,-1.5,2),(38,2,1.6),(43,-1,1.2))]; P(c,[(35,-4.6),(38,-2),(40,-4.6)],DARK,.05)
def w1(c):
    P(c,[(3,-2.4),(30,-3.6),(44,-8.5),(60,-8.5),(66,-4),(66,4),(60,8.5),(44,8.5),(30,3.6),(3,2.4)],WOOD,.6,.4); P(c,[(3,-2.4),(30,-3.6),(44,-8.5),(60,-8.5),(66,-4),(64,-2),(30,-1)],WOOD,.85,.75)
    for k in(-3,1,5): L(c,[(34,k*.6),(48,k),(62,k*.9)],.5,.5,WOOD,.25,.2)
    for u,v in((44,-9),(53,-10),(62,-8),(44,9),(53,10),(62,8),(50,0),(59,-2)): d=-1 if v<0 else 1; P(c,[(u-2,v),(u+2,v),(u,v+d*5)],IRON,.9,.6)
    for u in(8,12,16,20): L(c,[(u,-3),(u+1,3)],1,1,LEATH,.7,.4)
def w2(c): grip(c,16,LEATH,IRON); guard(c,19,9,ramp("#c08a5a"),2); blade(c,21,64,4.8,IRON,9); P(c,[(23,-1.2),(50,-.9),(50,.9),(23,1.2)],IRON,.25)
def w3(c): grip(c,17,LEATH,c.G,2.2); guard(c,20,12,c.G,2.2,3); blade(c,22,70,7,IRON,11); P(c,[(24,-1.8),(54,-1.4),(57,0),(54,1.4),(24,1.8)],c.A,.55,.45); gem(c,20,0,3.2,c.A)
def w4(c):
    shaft(c,46,WOOD,2.2); [L(c,[(u,-2.4),(u+1.2,2.4)],.8,.8,LEATH,.8,.4) for u in(6,10,14,18)]; c.ball(*F(2,0),3,IRON)
    hammer(c,IRON,DARK); P(c,[(44,-4),(62,-4),(62,4),(44,4)],c.A,.75,.4); gem(c,53,0,3.4,c.G)
def w5(c):
    shaft(c,50,DARK,1.7); [c.ball(*F(u,0),2.2,c.A) for u in(8,44)]
    P(c,[(46,-4),(52,-9),(58,-6),(74,0),(48,0)],c.A,.98,.8); P(c,[(46,4),(52,9),(58,6),(74,0),(48,0)],c.A,.6,.45); P(c,[(48,-5),(40,-13),(54,-9)],c.A,.95); P(c,[(48,5),(40,13),(54,9)],c.A,.5); gem(c,48,0,3.4,ramp("#4a7af0"))
    for u,v in((58,-13),(66,9),(36,-9),(40,17)): x,y=F(u,v); c.spark(int(x),int(y),2,c.A)
def w6(c):
    grip(c,24,LEATH,c.A,2.3); P(c,[(24,-4),(30,-9),(60,-15),(70,-9),(66,4),(40,7),(26,4)],DARK,.5,.2); P(c,[(26,4),(40,7),(66,4),(70,-9),(64,0),(40,3)],c.A,.95,.75); P(c,[(30,-9),(60,-15),(66,-12),(48,-6)],DARK,.85,.6); P(c,[(48,-6),(66,-12),(60,-2),(40,-1)],DARK,.3)
    L(c,[(30,0),(44,-5),(54,-3),(62,-9)],.7,.5,c.A,.9,.8); P(c,[(34,-9.5),(38,-5),(41,-11)],c.A,.2)
def w7(c):
    shaft(c,44,DARK,1.8); [c.ball(*F(u,0),2.2,c.G) for u in(4,14,40)]
    P(c,[(40,-3),(46,-12),(60,-13),(74,-3),(60,-4),(50,0),(42,2)],c.A,.95,.6); P(c,[(42,2),(50,0),(60,-4),(74,-3),(58,4),(46,5)],c.A,.5,.3); P(c,[(40,3),(36,13),(47,6)],c.A,.6)
    B=ramp("#ffe45a"); P(c,[(44,10),(54,8),(53,12),(64,10),(50,19),(51,14)],B,1,.8); P(c,[(50,-20),(57,-15),(55,-19),(62,-18),(50,-27),(54,-21)],B,1,.8); x,y=F(62,10); c.glow(x,y,10,B)
def w8(c):
    grip(c,20,DARK,c.A); guard(c,23,9,DARK,2,5); P(c,[(25,-5),(40,-9),(62,-2),(46,-1),(26,0)],c.A,.9,.6); P(c,[(26,0),(46,-1),(62,-2),(46,6),(26,5)],c.A,.45,.3); P(c,[(34,5),(30,11),(41,6)],BONE,.9); P(c,[(44,5),(42,11),(50,3)],BONE,.8); L(c,[(28,-1),(40,-3),(54,-2)],.8,.5,c.B,.9,.9); gem(c,23,0,3.4,c.A)
    for u,v,r in((62,6,2),(58,11,1.5),(69,0,1.6)): c.ball(*F(u,v),r,c.A,amb=.4)
def w9(c):
    shaft(c,52,ramp("#8a5a7a"),1.9); [c.ball(*F(u,0),2.4,c.G) for u in(4,16,38)]
    for i in range(9): a=i*.698; x,y=F(50,0); c.poly([(x+math.cos(a)*19,y+math.sin(a)*19),(x+math.cos(a+.2)*9,y+math.sin(a+.2)*9),(x+math.cos(a-.2)*9,y+math.sin(a-.2)*9)],c.G,.85)
    blade(c,52,74,4.5,c.G,12); P(c,[(44,2),(40,16),(50,20),(61,14),(57,2)],c.A,.65,.35); P(c,[(40,16),(50,20),(61,14),(51,17)],CREAMR,.8); P(c,[(45,-2),(47,-13),(56,-2)],c.A,.85); gem(c,50,0,5,FIRE)
def w10(c):
    shaft(c,66,DARK,1.9); [c.ball(*F(u,0),2.2,c.A) for u in(4,30,48)]
    crescent(c,[(66,6),(74,-22),(38,-33)],[(57,2),(60,-16),(38,-33)],c.A,CREAMR); P(c,[(60,3),(70,14),(66,1)],c.A,.6); gem(c,61,1,4,c.B)
    for u,v in((34,-18),(44,14),(24,-15)): x,y=F(u,v); c.glow(x,y,7,c.B); c.ball(x,y,2,c.B,amb=.5)
def w11(c):
    grip(c,17,LEATH,c.G,2.4); P(c,[(18,0),(22,-16),(26,-12),(25,-7),(29,-5),(25,0)],c.G,.95,.7); P(c,[(18,0),(22,16),(26,12),(25,7),(29,5),(25,0)],c.G,.6,.4)
    for u,h in((32,9),(42,10),(52,8)): flame(c,u,-6,h,FIRE,-1); flame(c,u+2,6,h,FIRE,1)
    blade(c,24,73,6.6,FIRE,14,ramp("#ffd65a")); gem(c,21,0,4,ramp("#ffd65a"))
def w12(c):
    grip(c,20,ramp("#7a2a3a"),c.G,2.1); guard(c,22,6,c.G,1.5)
    L(c,[(24,0),(48,-7),(73,-1)],3.8,1,BONE,.45,.5); L(c,[(24,-1.6),(48,-8.6),(73,-2)],2,.6,BONE,.95,1)
    for i in range(6): u=29+i*7; v=-3.5-4*math.sin((u-24)/49*3.1); P(c,[(u-2.4,v-1),(u+2.4,v-1),(u-1,v-7)],c.A,.9,.6)
    L(c,[(26,2.5),(48,-3),(66,-2)],.7,.5,ramp("#e8383a"),.9,.9); gem(c,22,0,3,ramp("#e8383a"))
def w13(c):
    grip(c,16,ramp("#3a5ab0"),c.G,2.4); guard(c,20,14,c.G,2.6,4); blade(c,22,73,7.4,CREAMR,10,c.A); [P(c,[(u,-7.6),(u+3,-12),(u+6,-7.6)],c.G,.95) or P(c,[(u,7.6),(u+3,12),(u+6,7.6)],c.G,.5) for u in(30,44)]
    P(c,[(13,0),(20,-8),(27,0),(20,8)],ramp("#4a7af0"),.8,.4); gem(c,20,0,3.2,CREAMR); L(c,[(30,0),(40,0),(58,0)],.6,.6,FIRE,.8,.8)
def w14(c):
    B=ramp("#7fb0ff"); pts=[(32+math.cos(a)*24-4,32+math.sin(a)*24+4) for a in[-2.45+i*.0245*1 for i in range(140)]]
    for i,(x,y) in enumerate(pts): r=2.9*math.sin(i/139*3.14)+.9; c.ball(x,y,r,c.A,amb=.2)
    c.curve([pts[0],((pts[0][0]+pts[-1][0])/2,(pts[0][1]+pts[-1][1])/2),pts[-1]],.5,.5,B,1,1)
    x,y=pts[70]; gem(c,0,0,0.1); c.ball(x,y,4.4,c.G,amb=.35); star4(c,x,y,8,.4,B); L(c,[(22,-2),(40,-2),(66,-2)],.8,.8,B,.9,1); x,y=F(68,-2); star4(c,x,y,7,.4,CREAMR)
    for i in(18,44,96,122): x,y=pts[i]; c.spark(int(x),int(y),3,B)
def w15(c):
    G=ramp("#b9a0ff"); grip(c,17,DARK,G,2.3); guard(c,20,12,G,2,-5); P(c,[(22,-7),(40,-5),(46,-8),(73,0),(22,0)],c.A,.85,.65); P(c,[(22,0),(73,0),(46,8),(40,5),(22,7)],c.A,.45,.3)
    P(c,[(25,-3),(44,-2.4),(64,0),(44,2.4),(25,3)],DARK,.12); R=random.Random(3)
    for _ in range(15): u=27+R.random()*30; v=(R.random()-.5)*4; x,y=F(u,v); c.put(int(x),int(y),R.choice([CREAM,c.B[5],G[4]]))
    gem(c,20,0,4,c.B)
def w16(c):
    grip(c,16,DARK,c.G,2.2); blade(c,30,73,6,c.A,14,ramp("#9ff4f4")); x,y=F(25,0); c.ball(x,y,9.5,c.G,amb=.3,bounce=c.G); c.ball(x,y,7.2,CREAMR,lambda a,b,z:-.08); c.curve([(x,y),(x,y-3),(x,y-5.5)],.7,.7,DARK,.1,.1); c.curve([(x,y),(x+2,y+1),(x+4,y+2)],.7,.7,DARK,.1,.1)
    for i in range(12): a=i*.5236; c.put(round(x+math.cos(a)*6),round(y+math.sin(a)*6),c.G[1])
    for u,v in((44,-12),(54,-10),(60,9),(47,12)): P(c,[(u,v),(u+4,v-2),(u+7,v+1),(u+3,v+2)],c.A,.95,.6)
def w17(c):
    shaft(c,40,DARK,1.9); [c.ball(*F(u,0),2.4,c.B) for u in(4,14,24)]; x,y=F(50,0); c.glow(x,y,26,c.B)
    P(c,[(36,-3),(48,-13),(44,-4),(74,0),(44,4),(48,13),(36,3)],c.A,.85,.4); blade(c,44,74,4,CREAMR,18); star4(c,x,y,15,.32,c.B); c.ball(x,y,4.5,c.G,amb=.6); c.ring(x,y,18,6,-.8,1,c.G,0,.9)
def w18(c):
    grip(c,17,DARK,c.G,2.6); guard(c,20,14,DARK,3,4); [P(c,[(22,s*13),(31,s*17),(26,s*9)],BONE,.9 if s<0 else .6) for s in(-1,1)]
    P(c,[(23,-8),(34,-10),(38,-7),(50,-10),(54,-7),(66,-6),(74,0),(23,0)],DARK,.65,.45); P(c,[(23,0),(74,0),(66,6),(54,7),(50,10),(38,7),(34,10),(23,8)],DARK,.3,.15)
    for q in([(24,0),(34,-5),(44,3),(54,-3),(70,0)],[(34,-2),(36,-6),(38,-8)],[(46,1),(50,5),(52,8)]): L(c,q,1.3,.7,FIRE,1,.85)
    gem(c,20,0,4.4,FIRE); [flame(c,u,s*7,7,FIRE,s) for u,s in((56,-1),(60,1))]
def w19(c):
    for s in(-1,1):
        for i in range(4): P(c,[(21,s*2),(25+i*5,s*(21-i*3)),(30+i*5,s*(17-i*3)),(26,s*3)],CREAMR,.95-i*.1 if s<0 else .65-i*.08)
    grip(c,16,c.A,c.G,2.4); blade(c,24,74,6.4,CREAMR,13,c.A); gem(c,21,0,5,c.A); x,y=F(62,0); c.spark(int(x),int(y),5,c.G)
def w20(c):
    grip(c,15,DARK,c.A,2.3); blade(c,31,74,5.6,c.A,12,DARK); x,y=F(26,0); c.ball(x,y,10.5,DARK); c.ball(x,y,9,CREAMR,amb=.3); c.ball(x,y,5.4,c.A,amb=.35); c.ball(x,y,2.6,DARK,lambda a,b,z:-.6); c.put(int(x-2),int(y-2),CREAM)
    c.ring(*F(50,0),14,5,.78,1,c.B,1,.9)
def w21(c):
    grip(c,17,DARK,c.A,2.3); guard(c,20,13,c.A,2,-3); R=random.Random(9)
    P(c,[(22,-7),(50,-7),(22,0)],c.A,.9); P(c,[(22,-7),(50,-6),(52,0),(48,6),(22,7)],c.A,.7,.35);
    for u in range(48,76,4):
        for v in range(-8,9,4):
            if R.random()<1.15-(u-44)/34: k=1.8+R.random()*1.2; q=v+R.random()*2; P(c,[(u-k,q-k),(u+k,q-k),(u+k,q+k),(u-k,q+k)],c.A if R.random()<.7 else c.B,.5+R.random()*.5)
    L(c,[(24,0),(36,0),(50,0)],1.2,.8,CREAMR,1,1); gem(c,20,0,4,c.B)
def w22(c):
    shaft(c,46,ramp("#d8c8ff"),2.2); [c.ball(*F(u,0),2.6,c.G) for u in(4,18,34)]
    hammer(c,c.A,c.G,17); x,y=F(53,0); c.ball(x,y,9,ramp("#4a8af0"),lambda a,b,z:(ramp("#5fd08a"),.1) if W(a*3+1,b*3)>.25 else 0); c.ring(x,y,14,4,.1,1,CREAMR,1,.9); c.spark(int(x-12),int(y-13),4,c.G)
def w23(c):
    shaft(c,66,DARK,2); [c.ball(*F(u,0),2.4,c.A) for u in(4,22,42)]
    crescent(c,[(67,8),(76,-24),(36,-34)],[(55,3),(58,-15),(36,-34)],DARK,c.A,.7,.2); x,y=F(61,1); c.ball(x,y,6,DARK,lambda a,b,z:-.7); c.ring(x,y,8.5,8.5,0,1.2,c.A,0,.9); c.ring(x,y,13,4,-.5,1,c.B,1,.9); R=random.Random(5)
    for _ in range(14): u=34+R.random()*22; x,y=F(u,-12-R.random()*8); c.put(int(x),int(y),c.A[4])
def w24(c):
    for s in(-1,1): P(c,[(19,0),(19,s*17),(24,s*12),(27,s*17),(28,s*9),(32,s*11),(27,0)],c.G,.95 if s<0 else .6,.7 if s<0 else .4)
    grip(c,15,ramp("#7a3ab0"),c.G,2.6); blade(c,25,75,7.4,c.G,13,CREAMR); [gem(c,u,0,2.4,R) for u,R in((33,ramp("#e8383a")),(42,ramp("#4a8af0")),(51,ramp("#4fd08a")))]; gem(c,22,0,5,c.B); x,y=F(72,0); c.spark(int(x),int(y),5,c.G)
CREAMR=ramp("#e9e4f2")
if __name__=="__main__":
    COL="#8d8577 #b08968 #a8b0c0 #58cf85 #35b865 #7fdff2 #3fb4ee #6aa8f4 #f0455f #b87af6 #a05af2 #f98038 #f0a030 #f5c040 #f0c030 #ec5aa4 #d95aec #b040d0 #ef4a44 #ff4a66 #f04af0 #48b8f2 #a860f4 #e8305a #f8c030".split()
    sh=Image.new("RGBA",(N*8,N*4))
    for i in range(25):
        c=C(COL[i],"#7fe9dc" if i in(8,10,11,15,17,18,20,23) else "#ffb45a"); tier=0 if i<3 else 1 if i<6 else 2 if i<9 else 3
        if tier: c.glow(34,30,20+tier*3.4,c.A,.35+tier*.2)
        globals()["w%d"%i](c)
        if i>11: c.dust(i,8 if i<18 else 14)
        sh.paste(c.img(),(i%8*N,i//8*N))
    sh.save("../pixel/weapons.png",optimize=True); bg=Image.new("RGB",sh.size,hx("#2a1620")); bg.paste(sh,(0,0),sh); bg.resize((1536,768),0).save("preview-weapons.png")
