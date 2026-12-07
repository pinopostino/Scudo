"""Scudo GDD: draws the University of Bari seal as 64x64 pixel art in the game's style
(gold ring with SIGILLUM UNIVERSITATIS BARENSIS and MCMXXV, shield, scrolls, ribbons, lighthouse, rays, sea)
and saves it 8x larger, nearest neighbour, as docs/manual/img/uniba-seal.png.
Use: python docs/manual/make-seal.py"""
import pathlib
from PIL import Image
import math
N=64; C=32.0
NAVY=(38,48,106); GOLD=(232,188,78); GOLDD=(178,128,40); WHITE=(236,240,238); RED=(222,64,52); REDD=(150,36,30)
GREEN=(56,156,74); GREEND=(30,100,50); SKY=(146,206,236); SEA=(36,104,196); SEAD=(24,72,150); CREAM=(255,236,150)
GRAY=(176,186,200); MTN=(112,128,160); ROCK=(150,110,60)
img=Image.new('RGBA',(N,N),(0,0,0,0)); P=img.load()
def put(x,y,c):
  if 0<=x<N and 0<=y<N: P[x,y]=c+(255,)
def rad(x,y): return math.hypot(x+.5-C,y+.5-C)
FONT={'S':["111","100","111","001","111"],'I':["1","1","1","1","1"],'G':["111","100","101","101","111"],
'L':["10","10","10","10","11"],'U':["101","101","101","101","111"],'M':["10001","11011","10101","10001","10001"],
'N':["1001","1101","1011","1001","1001"],'V':["101","101","101","101","010"],'E':["111","100","110","100","111"],
'R':["110","101","110","101","101"],'T':["111","010","010","010","010"],'A':["010","101","111","101","101"],
'B':["110","101","110","101","110"],'C':["11","10","10","10","11"],'X':["101","101","010","101","101"]}
# base disc
R_OUT=31.6; R_B1=30.2; R_B0=22.6; R_IN=21.6
for y in range(N):
  for x in range(N):
    d=rad(x,y)
    if d>R_OUT: continue
    if d>R_B1: put(x,y,NAVY)
    elif d>R_B0: put(x,y,GOLD)
    elif d>R_IN: put(x,y,NAVY)
    else: put(x,y,SKY if y<41 else SEA)
# ring text on the middle of the gold band
RM=26.5
def word(wd, center_deg, q, bottom=False):
  # straight along one axis, following the circle on the other: pixel letters never shear
  widths=[len(FONT[c][0]) for c in wd]; total=sum(widths)+len(wd)-1
  th0=math.radians(center_deg); px0=C+RM*math.sin(th0); py0=C-RM*math.cos(th0)
  pos=-total/2
  for c,w in zip(wd,widths):
    g=FONT[c]; h=5; a=pos; pos+=w+1   # a = offset of the glyph's first column
    def arc(t): return math.sqrt(max(0,RM*RM-t*t))
    for r in range(h):
      for k in range(w):
        if g[r][k]!='1': continue
        if q==0 and not bottom:
          gx=math.floor(px0+a)+k; cy=C-arc(px0+a+w/2-C); gy=round(cy-2)+r
        elif bottom:
          gx=math.floor(px0+a)+k; cy=C+arc(px0+a+w/2-C); gy=round(cy-3)+r
        elif q==3:   # left side, reads upward, tops outward
          gy=math.floor(py0-a)-k; cx=C-arc(py0-a-w/2-C); gx=round(cx-3)+r
        else:        # right side, reads downward, tops outward
          gy=math.floor(py0+a)+k; cx=C+arc(py0+a+w/2-C); gx=round(cx+2)-r
        put(int(gx),int(gy),NAVY)
word("SIGILLUM",-100,3)
word("UNIVERSITATIS",0,0)
word("BARENSIS",100,1)
word("MCMXXV",180,0,bottom=True)
for sx in (-17,16): put(32+sx,55,NAVY)   # the two dots beside the year
# sea waves
for y in (44,47,50,53):
  for x in range(N):
    if rad(x,y)<R_IN and (x+y//3)%5<2: put(x,y,SEAD)
# mountains
for x in range(39,55):
  h=max(5-abs(x-44), 4-abs(x-50))
  h=max(0,min(5,h))
  for y in range(41-h,41):
    if rad(x,y)<R_IN: put(x,y,MTN)
# rays from lamp
lx,ly=31,32
for x in range(33,55):
  t=(x-lx)
  for y in range(ly-1-t//4, ly+1+t//5):
    if rad(x,y)<R_IN and (y-ly+x//2)%3!=0: put(x,y,CREAM)
# lighthouse
for y in range(33,43):
  for x in range(28,32): put(x,y,WHITE if x<31 else GRAY)
for x in range(28,32): put(x,36,RED); put(x,39,RED)
for x in range(27,33): put(x,32,NAVY)
put(29,31,CREAM); put(30,31,CREAM)
for x in range(28,32): put(x,30,NAVY)
for x in range(24,37):
  for y in range(42,45):
    if abs(x-30)+ (y-42)*2 < 8 and rad(x,y)<R_IN: put(x,y,ROCK)
# gold scrollwork behind shield (mirrored curls)
SCR=["..........##....",
     "........##..#...",
     ".......#..##.#..",
     "......#.##..##..",
     ".###..#.#....#..",
     "#...#.#..#...#..",
     "#.#.#..#..####..",
     "#..#....#.......",
     ".#.......##.....",
     "..##.......###..",
     "....###.....##..",
     ".......######..."]
for j,row in enumerate(SCR):
  for i,ch in enumerate(row):
    if ch=='#':
      for x in (12+i, 51-i):
        y=14+j
        if rad(x,y)<R_IN: put(x,y,GOLD)
for j,row in enumerate(SCR):
  for i,ch in enumerate(row):
    if ch=='#' and j+1<len(SCR) and SCR[j+1][i]!='#':
      for x in (12+i, 51-i):
        if rad(x,15+j)<R_IN and P[x,15+j][:3]==SKY: put(x,15+j,GOLDD)
# ribbons
for x in range(14,24):
  for y in range(28,31):
    if rad(x,y)<R_IN: put(x,y,GREEN if y!=29 else WHITE)
for x in range(40,50):
  for y in range(28,31):
    if rad(x,y)<R_IN: put(x,y,RED if y!=29 else WHITE)
for x in range(14,24,3): put(x,31,GREEND)
for x in range(41,50,3): put(x,31,REDD)
# shield (overlapping band slightly like the original)
top=12; bot=30; L=27; Rr=37
for y in range(top,bot+1):
  inset=0 if y<24 else (y-23)
  xl=L+inset; xr=Rr-inset
  if xl>xr: continue
  for x in range(xl,xr+1):
    edge = x in (xl,xr) or y in (top,bot) or (y>=24 and (x==xl or x==xr))
    put(x,y,NAVY if edge else (WHITE if x<32 else RED))

out=pathlib.Path(__file__).resolve().parent/'img'/'uniba-seal.png'
img.resize((N*8,N*8),Image.NEAREST).save(out)
print('seal:',out)
