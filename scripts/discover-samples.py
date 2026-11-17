import urllib.request, urllib.parse, json
for category in ['Japanese pronunciation','Mandarin pronunciation']:
 u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','list':'categorymembers','cmtitle':'Category:'+category,'cmlimit':100,'cmtype':'file'})
 data=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'HibikiLanguagePractice/1.0'})))
 print(category,json.dumps([d['title'] for d in data.get('query',{}).get('categorymembers',[])],ensure_ascii=True))
