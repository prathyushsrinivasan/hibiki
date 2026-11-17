import urllib.request, urllib.parse, json, re, pathlib, time
root=pathlib.Path(__file__).resolve().parents[1]
samples=json.loads((root/'src/samples.json').read_text(encoding='utf-8'))
entries=[('ja-thanks','ja','ありがとう','Arigatō','Thank you','Ja-arigato.oga'),('ja-welcome','ja','いらっしゃい','Irasshai','Welcome','Ja-irasshai.ogg'),('ja-name','ja','名前','Namae','Name','Ja-namae.ogg'),('zh-eat','zh','吃饭','Chī fàn','To eat','Zh-chīfàn.ogg'),('zh-rest','zh','休息','Xiūxi','To rest','Zh-xiūxi.ogg'),('zh-rain','zh','下雨','Xià yǔ','To rain','Zh-xiàyǔ.ogg')]
headers={'User-Agent':'HibikiLanguagePractice/1.0 (educational app)'}
u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','titles':'|'.join('File:'+e[5] for e in entries),'prop':'imageinfo','iiprop':'url|extmetadata'})
data=json.load(urllib.request.urlopen(urllib.request.Request(u,headers=headers)))
pages={p['title']:p for p in data['query']['pages'].values()}
for id,lang,text,reading,meaning,title in entries:
 if any(s['id']==id for s in samples):continue
 page=pages.get('File:'+title);info=page.get('imageinfo',[{}])[0] if page else {}
 if not info.get('url'):print('missing:',title.encode('ascii','backslashreplace'));continue
 url=info['url'].split('?')[0];ext=url.rsplit('.',1)[1];path=root/'public/audio'/(id+'.'+ext)
 try:path.write_bytes(urllib.request.urlopen(urllib.request.Request(urllib.parse.quote(url,safe=':/%'),headers=headers)).read())
 except Exception:
  transcode=url.replace('/commons/','/commons/transcoded/')+'/'+url.rsplit('/',1)[1]+'.mp3'
  path=root/'public/audio'/(id+'.mp3')
  try:path.write_bytes(urllib.request.urlopen(urllib.request.Request(urllib.parse.quote(transcode,safe=':/%'),headers=headers)).read())
  except Exception as e: print('failed:',title.encode('ascii','backslashreplace'),str(e));continue
 meta=info['extmetadata']
 samples.append({'id':id,'language':lang,'text':text,'reading':reading,'meaning':meaning,'category':'Everyday essentials','url':'/audio/'+path.name,'author':re.sub('<[^>]*>','',meta.get('Artist',{}).get('value','Wikimedia contributor')),'source':info['descriptionurl'],'license':meta.get('LicenseShortName',{}).get('value',''),'licenseUrl':meta.get('LicenseUrl',{}).get('value',''),'originalFile':page['title'],'note':'Human recording · Wikimedia Commons'})
 print('bundled',id,meta.get('LicenseShortName',{}).get('value',''))
 time.sleep(.5)
(root/'src/samples.json').write_text(json.dumps(samples,ensure_ascii=False,indent=2),encoding='utf-8')
