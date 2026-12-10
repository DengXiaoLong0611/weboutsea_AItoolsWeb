"""Typeset original text overlays; FFmpeg composes existing product sample assets.
No AI calls. No source photo is changed. Run from the project root.
"""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import subprocess
root=Path.cwd()
out=root/'docs/marketing/2026-12-07/assets'
src=root/'public/tools/pet-portrait'
font='/System/Library/Fonts/Supplemental/Arial.ttf'
bold='/System/Library/Fonts/Supplemental/Arial Bold.ttf'
ink='#294139'; muted='#607064'; accent='#A36546'
def overlay(index, heading, sub, footer):
 im=Image.new('RGBA',(1080,1920),(0,0,0,0));d=ImageDraw.Draw(im)
 def line(text,y,size,color=ink,b=False):
  f=ImageFont.truetype(bold if b else font,size)
  box=d.textbbox((0,0),text,font=f);d.text(((1080-(box[2]-box[0]))/2,y),text,font=f,fill=color)
 line('PET WITH ME',160,35,muted,True)
 for n,text in enumerate(heading):line(text,300+n*95,76,ink,True)
 line(sub,1460,36,muted)
 line(footer,1540,40,accent,True)
 line('AI-generated studio example. Results vary.',1690,28,muted)
 line('Concept video using existing website samples.',1736,25,muted)
 p=out/f'text-{index}.png';im.save(p);return p
texts=[overlay(1,['Separate photos.','A shared story.'],'A photo of you + a photo of your pet','Start with your favorite faces'),overlay(2,['One portrait.','Together.'],'Two separate photos, one AI scene','Pet With Me'),overlay(3,['A little moment.','Worth keeping.'],'AI portraits of people and their pets','pet-with-me.com')]
filters=[
 '[1:v]scale=460:460[a];[2:v]scale=460:460[b];[0:v][a]overlay=60:720[c];[c][b]overlay=560:720[d];[d][3:v]overlay=0:0[v]',
 '[1:v]scale=940:940[a];[0:v][a]overlay=70:490[b];[b][2:v]overlay=0:0[v]',
 '[1:v]scale=880:880[a];[0:v][a]overlay=100:550[b];[b][2:v]overlay=0:0[v]'
]
for i in range(3):
 args=['ffmpeg','-y','-hide_banner','-loglevel','error','-f','lavfi','-i','color=c=0xF5F1E7:s=1080x1920:r=24']
 images=[src/'guide-person.webp',src/'guide-pet.webp',texts[i]] if i==0 else [src/'guide-result.webp',texts[i]]
 for image in images:args+=['-loop','1','-i',str(image)]
 args+=['-filter_complex',filters[i],'-map','[v]','-t','5','-r','24','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p',str(out/f'scene-{i+1}.mp4')]
 subprocess.run(args,check=True)
(out/'concat.txt').write_text(''.join(f"file 'scene-{i+1}.mp4'\n" for i in range(3)))
subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-f','concat','-safe','0','-i',str(out/'concat.txt'),'-c','copy','-movflags','+faststart',str(out/'Pet-With-Me-15s-concept.mp4')],check=True)
subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-ss','7','-i',str(out/'Pet-With-Me-15s-concept.mp4'),'-frames:v','1',str(out/'video-proof.jpg')],check=True)
print('Created 1080x1920, 15-second silent MP4 concept')
