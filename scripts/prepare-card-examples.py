"""Download the three human sentence examples added for word cards.

Provider examples are publicly available native-speaker samples used for this
personal project under their separate terms; no open redistribution license is
claimed. Tatoeba's noncommercial audio retains its individual attribution.
"""
import json,pathlib,ssl,urllib.request
ROOT=pathlib.Path(__file__).resolve().parents[1]
ctx=ssl.create_default_context();ctx.verify_flags &= ~ssl.VERIFY_X509_STRICT
def get(url):
 return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'HibikiLanguagePractice/3.0'}),context=ctx,timeout=30)
entries=[
 {'id':'ja-context-greeting','language':'ja','text':'こんにちは、松島さん、お元気ですか？','reading':'Konnichiwa, Matsushima-san, o-genki desu ka?','meaning':'Hello, Mr. Matsushima, how are you?','download':'https://d1pra95f92lrn3.cloudfront.net/audio/1409231.mp3','author':'JapanesePod101 / Innovative Language','source':'https://www.japanesepod101.com/japanese-vocabulary-lists/what-was-the-first-phrase-you-learned','license':'Provider terms · personal project','licenseUrl':'https://www.japanesepod101.com/terms-of-service/','note':'Human native-speaker sentence example; PCM conversion. Separate provider terms apply.'},
 {'id':'zh-context-well-thanks','language':'zh','text':'我很好，谢谢，你呢？','reading':'Wǒ hěn hǎo, xièxie, nǐ ne?','meaning':"I’m good, thank you. How about you?",'download':'https://d1pra95f92lrn3.cloudfront.net/audio/290855.mp3','author':'ChineseClass101 / Innovative Language','source':'https://www.chineseclass101.com/chinese-vocabulary-lists/what-was-the-first-phrase-you-learned','license':'Provider terms · personal project','licenseUrl':'https://www.chineseclass101.com/terms-of-service/','note':'Human native-speaker sentence example; PCM conversion. Separate provider terms apply.'},
]
with get('https://api.tatoeba.org/unstable/audios?lang=jpn&limit=100') as r: available=json.load(r)['data']
audio=next(a for a in available if a['id']==12636)
if audio['license']!='CC BY-NC 4.0' or audio['sentence']['is_unapproved']:raise ValueError('Review changed Tatoeba source terms before use.')
entries.append({'id':'ja-context-please-hurry','language':'ja','text':audio['sentence']['text'],'reading':'Isoide kudasai.','meaning':'Please hurry.','download':'https://api.tatoeba.org/v1/audios/12636/file','author':audio['author'],'source':'https://tatoeba.org/en/sentences/show/'+str(audio['sentence']['id']),'license':audio['license'],'licenseUrl':'https://creativecommons.org/licenses/by-nc/4.0/','textAuthor':audio['sentence']['owner'],'textLicense':audio['sentence']['license'],'textLicenseUrl':'https://creativecommons.org/licenses/by/2.0/fr/','note':'Human sentence recording from Tatoeba; noncommercial audio; PCM conversion'})
samples=json.loads((ROOT/'src/samples.json').read_text(encoding='utf-8'))
for entry in entries:
 target=ROOT/'source-audio'/(entry['id']+'.mp3')
 if not target.exists():
  with get(entry['download']) as r:data=r.read(2000000)
  if len(data)<500:raise ValueError('Invalid sentence audio')
  target.write_bytes(data)
 clip={k:v for k,v in entry.items() if k!='download'}
 clip.update({'url':'/audio/'+entry['id']+'.mp3','category':'Word card examples','difficulty':'Beginner','tags':['sentence','human-audio','word-cards']})
 if not any(c['id']==entry['id'] for c in samples):samples.append(clip)
 print('Prepared native sentence:',entry['id'],flush=True)
(ROOT/'source-audio/card-example-attribution.json').write_text(json.dumps({'entries':entries,'tatoebaEvidence':audio},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(ROOT/'src/samples.json').write_text(json.dumps(samples,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
