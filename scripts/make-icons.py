from PIL import Image,ImageDraw
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'public'
for size in [192,512]:
 image=Image.new('RGB',(size,size),'#193e33');draw=ImageDraw.Draw(image)
 for x,y1,y2 in [(126,228,284),(191,170,342),(256,120,392),(321,185,327),(386,223,289)]:
  k=size/512;w=25*k;r=w/2
  draw.rounded_rectangle((x*k-r,y1*k-r,x*k+r,y2*k+r),radius=r,fill='#d7edaa')
 image.save(root/f'icon-{size}.png')
