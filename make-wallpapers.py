from pathlib import Path
from random import Random
from math import sin,cos,pi
r=Random(276)
out=Path('extension/wallpapers')
def svg(name,bg,body):
 out.joinpath(name+'.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><filter id="soft"><feGaussianBlur stdDeviation="28"/></filter><radialGradient id="glow"><stop stop-color="#ffffff" stop-opacity=".75"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs><path fill="'+bg+'" d="M0 0h1600v1000H0z"/>'+body+'</svg>')
def stars(n=95):
 return ''.join(f'<circle cx="{r.randrange(1600)}" cy="{r.randrange(1000)}" r="{r.choice([.7,1,1.4,1.8])}" fill="#dcedff" opacity="{r.uniform(.18,.67):.2f}"/>' for _ in range(n))
palette=['#60dbc6','#85c8f8','#9690ed','#e483c9','#ffcd9a','#78cfb5']
arcs=[]
for i in range(12):
 rx=170+i*49;ry=93+i*39
 arcs.append(f'<ellipse cx="810" cy="490" rx="{rx}" ry="{ry}" transform="rotate(-24 810 490)" fill="none" stroke="{palette[i%len(palette)]}" stroke-width="{17+i%3*8}" stroke-opacity="{.52-i*.023:.2f}"/>')
svg('prism-tide','#10162b','<g filter="url(#soft)" opacity=".7">'+''.join(arcs)+'</g><g>'+''.join(arcs)+'</g>'+stars(85))
sky='<linearGradient id="s" x2="0" y2="1"><stop stop-color="#17172c"/><stop offset="1" stop-color="#6b5376"/></linearGradient><path fill="url(#s)" d="M0 0h1600v1000H0z"/>'
mountains=''
for n,color in enumerate(['#4b4c73','#323952','#20283f','#171f32']):
 pts=[(i,570+n*64-r.randrange(40,190)) for i in range(0,1700,100)]
 mountains+=f'<path fill="{color}" d="M0 1000L'+' '.join(f'{x} {y}' for x,y in pts)+'L1600 1000Z"/>'
svg('alpine-night','#151c31','<defs>'+sky.split('</linearGradient>')[0]+'</linearGradient></defs>'+sky.split('</linearGradient>')[1]+stars(72)+'<circle cx="1080" cy="295" r="105" fill="#eac4aa" opacity=".72"/>'+mountains)
topo=''
for i in range(11):
 y=490+i*40;topo+=f'<path fill="none" stroke="#e59a75" opacity="{.39-i*.024:.2f}" stroke-width="3" d="M-70 {y+50} Q 340 {y-85} 730 {y+15} T 1690 {y-45}"/>'
svg('copper-horizon','#211825','<circle cx="1060" cy="480" r="570" fill="#ae6145" opacity=".43" filter="url(#soft)"/><circle cx="1050" cy="435" r="183" fill="#e39d72" opacity=".7"/><path d="M0 575h1600v425H0z" fill="#211825"/>'+topo+stars(32))
rings=''.join(f'<ellipse rx="{210+i*58}" ry="{75+i*23}" transform="translate(815 495) rotate(-18)" fill="none" stroke="#96b9ff" stroke-opacity=".31" stroke-width="{1+i%3}"/>' for i in range(9))
svg('quiet-orbit','#0b132a',stars(120)+'<circle cx="815" cy="495" r="201" fill="#254b72" filter="url(#soft)" opacity=".75"/><circle cx="815" cy="495" r="165" fill="#233b60"/>'+rings+'<circle cx="1210" cy="320" r="15" fill="#bfd8f7"/>')
waves=''.join(f'<path d="M0 {280+i*26} C450 {110+i*37} 830 {820+i*14} 1600 {300+i*39}" fill="none" stroke="{["#675fa5","#4494ae","#7a76ce","#4bbbaf"][i%4]}" opacity=".35" stroke-width="{5+i%4*4}"/>' for i in range(14))
svg('indigo-current','#10162c','<g opacity=".7" filter="url(#soft)">'+waves+'</g>'+waves+stars(45))
leaves=''.join(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{a//2}" fill="{c}" transform="rotate({ang} {x} {y})" opacity=".23"/>' for x,y,a,c,ang in [(r.randrange(1600),r.randrange(1000),r.randrange(90,350),r.choice(['#67dab4','#388579','#72b9bd','#567d9a']),r.randrange(180)) for _ in range(26)])
svg('glass-garden','#0f262e',leaves+'<g filter="url(#soft)" opacity=".55">'+leaves+'</g>')
