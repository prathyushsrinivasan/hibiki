import urllib.request, urllib.parse, json, re, pathlib, concurrent.futures
root = pathlib.Path(__file__).resolve().parents[1]
out = root/'public'/'audio'; out.mkdir(parents=True, exist_ok=True)
headers={'User-Agent':'HibikiLanguagePractice/1.0 (educational audio attribution)'}
queries=[('ja-hello','ja','こんにちは','Konnichiwa','Hello','Japanese pronunciation konnichiwa'),('ja-thanks','ja','ありがとう','Arigatō','Thank you','Japanese pronunciation arigatou'),('ja-morning','ja','おはよう','Ohayō','Good morning','Japanese pronunciation ohayou'),('ja-sorry','ja','すみません','Sumimasen','Excuse me','Japanese pronunciation sumimasen'),('zh-hello','zh','你好','Nǐ hǎo','Hello','Mandarin pronunciation 你好 filetype:audio'),('zh-thanks','zh','谢谢','Xièxie','Thank you','Mandarin pronunciation 谢谢 filetype:audio'),('zh-bye','zh','再见','Zàijiàn','Goodbye','Mandarin pronunciation 再见 filetype:audio'),('zh-love','zh','爱','Ài','Love','Mandarin pronunciation 爱 filetype:audio')]
def get(q):
 u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(q)
 return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=headers)))
def fetch(entry):
 id,lang,text,reading,meaning,search=entry
 search='intitle:'+text+' filetype:audio'
 q={'action':'query','format':'json','generator':'search','gsrsearch':search,'gsrnamespace':6,'gsrlimit':5,'prop':'imageinfo','iiprop':'url|extmetadata'}
 pages=get(q).get('query',{}).get('pages',{}).values()
 pages=sorted(pages,key=lambda p:p.get('index',100))
 for page in pages:
  info=page.get('imageinfo',[{}])[0]; url=info.get('url','').split('?')[0]
  if not url.endswith(('.ogg','.wav','.mp3')): continue
  if lang=='ja' and not ('Ja-' in page['title'] or '(ja)' in page['title'] or 'Japanese' in page['title']):continue
  if lang=='zh' and not ('Zh' in page['title'] or '(cmn)' in page['title'] or 'Chinese' in page['title']):continue
  meta=info['extmetadata']; artist=re.sub('<[^>]*>','',meta.get('Artist',{}).get('value','Wikimedia contributor'))
  ext=url.rsplit('.',1)[1]; path=out/(id+'.'+ext)
  safeurl=urllib.parse.quote(url,safe=':/%')
  try:
   path.write_bytes(urllib.request.urlopen(urllib.request.Request(safeurl,headers=headers)).read())
  except Exception as e:
   print('Download skipped:',page['title'].encode('ascii','backslashreplace').decode(),str(e)); continue
  return {'id':id,'language':lang,'text':text,'reading':reading,'meaning':meaning,'category':'Everyday essentials','url':'/audio/'+path.name,'author':artist,'source':info['descriptionurl'],'license':meta.get('LicenseShortName',{}).get('value',''),'licenseUrl':meta.get('LicenseUrl',{}).get('value',''),'originalFile':page['title'],'note':'Human recording · Wikimedia Commons'}
 return {'missing':id,'query':search}
if __name__=='__main__':
 existing=json.loads((root/'src'/'samples.json').read_text(encoding='utf-8'))
 results=existing[:]
 for query in queries:
  if any(r.get('id')==query[0] for r in existing):continue
  try:results.append(fetch(query))
  except Exception as e: print('Search skipped:',str(e))
 print(json.dumps(results,ensure_ascii=True,indent=2))
 good=[r for r in results if 'missing' not in r]
 (root/'src').mkdir(exist_ok=True)
 (root/'src'/'samples.json').write_text(json.dumps(good,ensure_ascii=False,indent=2),encoding='utf-8')
