"""Build 100 additional words per language with licensed native human context audio.

Preparation only: pip install -r scripts/content-requirements.txt
Downloads are cached under artifacts/content-cache; builds never access the network.
Frequency ranks are original OpenSubtitles token ranks, not universal language ranks.
New cards use full sentence audio, never sentence cuts presented as isolated words.
"""
import argparse,collections,concurrent.futures,gzip,hashlib,html,json,pathlib,re,ssl,sys,tarfile,time,urllib.request,zipfile,xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[1]
if (ROOT/'artifacts/python-deps').exists():sys.path.insert(0,str(ROOT/'artifacts/python-deps'))
from janome.tokenizer import Tokenizer
from pykakasi import kakasi
from pypinyin import lazy_pinyin,Style
import jaconv
import jieba

CACHE=ROOT/'artifacts/content-cache';CACHE.mkdir(parents=True,exist_ok=True)
SOURCES={
 'frequency-ja':('https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/ja/ja_full.txt','artifacts/frequency-ja.txt'),
 'frequency-zh':('https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/zh_cn/zh_cn_full.txt','artifacts/index-frequency-zh'),
 'jmdict':('https://www.edrdg.org/pub/Nihongo/JMdict_e.gz','artifacts/probe-dict.bin'),
 'cedict':('https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz','artifacts/probe-cedict.bin'),
 'audio-index':('https://downloads.tatoeba.org/exports/sentences_with_audio.tar.bz2','artifacts/index-audio-index'),
 'pairs-ja':('https://www.manythings.org/anki/jpn-eng.zip','artifacts/index-ja-pairs'),
 'pairs-zh':('https://www.manythings.org/anki/cmn-eng.zip','artifacts/index-zh-pairs'),
 'speaker-Mizu':('https://tatoeba.org/en/user/profile/Mizu','artifacts/speaker-Mizu.html'),
 'speaker-GlossaMatik':('https://tatoeba.org/en/user/profile/GlossaMatik','artifacts/speaker-GlossaMatik.html'),
 'speaker-zhoucantd':('https://tatoeba.org/en/user/profile/zhoucantd','artifacts/speaker-zhoucantd.html'),
 'all-cmn':('https://downloads.tatoeba.org/exports/per_language/cmn/cmn_sentences.tsv.bz2','artifacts/all-cmn.bz2'),
}
CTX=ssl.create_default_context()
if hasattr(ssl,'VERIFY_X509_STRICT'):CTX.verify_flags &= ~ssl.VERIFY_X509_STRICT

def download(url,target,maximum=70*1024*1024):
 if target.exists():return target.read_bytes()
 for attempt in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'HibikiLanguagePractice/4.0 (offline educational vocabulary; attributed audio)'}),context=CTX,timeout=35) as response:data=response.read(maximum+1)
   if len(data)>maximum or len(data)<50:raise ValueError('Unexpected download size: '+url)
   target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data);return data
  except Exception:
   if attempt==2:raise
   time.sleep(1+attempt)

def source(name):
 url,seed=SOURCES[name];target=CACHE/name
 if not target.exists() and (ROOT/seed).exists():target.write_bytes((ROOT/seed).read_bytes())
 return download(url,target)

def dictionaries():
 ja={}
 tree=ET.fromstring(gzip.decompress(source('jmdict')))
 for entry in tree.findall('entry'):
  kana=entry.findall('r_ele');written=entry.findall('k_ele')
  for form in written or kana:
   text=form.findtext('keb') or form.findtext('reb')
   readings=[x for x in kana if not x.findall('re_restr') or text in [r.text for r in x.findall('re_restr')]]
   if not readings:continue
   reading=readings[0].findtext('reb')
   senses=[x for x in entry.findall('sense') if (not x.findall('stagk') or text in [r.text for r in x.findall('stagk')]) and (not x.findall('stagr') or reading in [r.text for r in x.findall('stagr')])]
   glosses=[g.text for sense in senses[:1] for g in sense.findall('gloss') if g.text]
   if not glosses:continue
   candidate={'reading':reading,'meaning':' / '.join(glosses[:2]),'dictionaryId':entry.findtext('ent_seq'),'common':bool(form.findall('ke_pri') or form.findall('re_pri'))}
   ja.setdefault(text,[]).append(candidate)
 zh={}
 for line in gzip.decompress(source('cedict')).decode('utf-8').splitlines():
  match=re.match(r'(\S+) (\S+) \[([^]]+)\] /(.+)/$',line)
  if not match:continue
  traditional,text,pinyin,gloss=match.groups()
  if pinyin[:1].isupper() or re.search(r'^(surname|variant of|old variant|Japanese|see |Taiwan pr\.)',gloss):continue
  candidate={'readingNumeric':pinyin,'reading':' '.join(lazy_pinyin(text,style=Style.TONE,neutral_tone_with_five=True)), 'meaning':' / '.join(gloss.split('/')[:2]),'dictionaryId':traditional+' '+text+' ['+pinyin+']'}
  # Display the source dictionary pronunciation, including its neutral tones.
  from pypinyin.contrib.tone_convert import to_tone
  candidate['reading']=' '.join(to_tone(s.lower().replace('u:','v')) for s in pinyin.split())
  zh.setdefault(text,[]).append(candidate)
 return ja,zh

def sentences(lang):
 with tarfile.open(fileobj=__import__('io').BytesIO(source('audio-index')),mode='r:bz2') as archive:lines=archive.extractfile('sentences_with_audio.csv').read().decode('utf-8').splitlines()
 authors=['Mizu'] if lang=='ja' else ['GlossaMatik','zhoucantd'];audio={}
 for line in lines:
  parts=line.split('\t')
  if len(parts)==5 and parts[2] in authors and parts[3]=='CC BY-NC 4.0':audio[int(parts[0])]=parts
 with zipfile.ZipFile(__import__('io').BytesIO(source('pairs-'+lang))) as archive:rows=archive.read('jpn.txt' if lang=='ja' else 'cmn.txt').decode('utf-8').splitlines()
 result={}
 for row in rows:
  meaning,text,credit=row.split('\t');ids=re.findall(r'#(\d+) \(([^)]*)\)',credit)
  sid=int(ids[1][0])
  if sid not in audio or len(text)<6 or len(text)>65:continue
  if re.search(r'kill|murder|suicide|rape|drunk|smoke|smoking',meaning,re.I):continue
  result[sid]={'id':sid,'text':text,'meaning':meaning,'textOwner':ids[1][1],'translationId':int(ids[0][0]),'translationOwner':ids[0][1],'audioId':int(audio[sid][1]),'author':audio[sid][2],'license':audio[sid][3],'attributionUrl':audio[sid][4],'pairAttribution':credit}
 if lang=='zh':
  import bz2,urllib.parse
  all_text={int(p[0]):p[2] for line in bz2.decompress(source('all-cmn')).decode('utf-8').splitlines() if len(p:=line.split('\t'))==3}
  def supplement(sid):
   if sid in result:return None
   text=all_text.get(sid)
   if not text:return None
   url='https://tatoeba.org/en/api_v0/search?'+urllib.parse.urlencode({'from':'cmn','to':'eng','query':'"'+text+'"','has_audio':'yes'})
   data=json.loads(download(url,CACHE/('sentence-'+str(sid)),2*1024*1024))
   sentence=next((s for s in data['results'] if s['id']==sid),None)
   if not sentence:return None
   translations=[t for group in sentence.get('translations',[]) for t in group if t.get('lang')=='eng']
   if not translations:return None
   t=translations[0]
   english_url='https://tatoeba.org/en/api_v0/search?'+urllib.parse.urlencode({'from':'eng','to':'cmn','query':'"'+t['text']+'"'})
   english=json.loads(download(english_url,CACHE/('translation-'+str(t['id'])),2*1024*1024))
   original=next((e for e in english['results'] if e['id']==t['id']),None)
   if not original or not original.get('user'):return None
   return {'id':sid,'text':sentence['text'],'meaning':t['text'],'textOwner':sentence['user']['username'],'translationId':t['id'],'translationOwner':original['user']['username'],'audioId':int(audio[sid][1]),'author':audio[sid][2],'license':audio[sid][3],'attributionUrl':audio[sid][4],'pairAttribution':f"Tatoeba #{sid} ({sentence['user']['username']}) and English #{t['id']} ({original['user']['username']})"}
  with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
   for sentence in pool.map(supplement,audio):
    if sentence:result[sentence['id']]=sentence
 return result

def native_evidence(author,lang):
 page=source('speaker-'+author).decode('utf-8');decoded=html.unescape(page)
 match=re.search(r'vm\.init\((\[\{.*?\}\])\)',decoded,re.S)
 if not match:raise ValueError('Native language evidence missing for '+author)
 languages=json.loads(match.group(1));item=next(x for x in languages if x.get('language_code')==lang and x.get('level')==5)
 return {'author':author,'profile':SOURCES['speaker-'+author][0],'language':item['language_code'],'selfReportedLevel':item['level'],'profileSha256':hashlib.sha256(page.encode()).hexdigest()}

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--download',action='store_true');args=parser.parse_args()
 ja,zh=dictionaries();tokenizer=Tokenizer();romanizer=kakasi()
 overrides=json.loads((ROOT/'scripts/frequency-sense-overrides.json').read_text(encoding='utf-8'))
 sentence_overrides=json.loads((ROOT/'scripts/frequency-sentence-overrides.json').read_text(encoding='utf-8'))
 existing={'ja':{'こんにちは','ありがとう','本当','心配','する','何','飲む','急ぐ'},'zh':{'你','好','谢谢','想','吃','什么','请','坐'}}
 output={'words':[],'expressions':[],'wordSets':[]};evidence={'retrieved':'2026-11-24','selection':'First 100 additional eligible dictionary headwords by original OpenSubtitles token rank with a complete licensed recording by a self-identified native speaker. Punctuation, fragments, proper names, existing words, and words lacking eligible context are skipped. This is a coverage-constrained high-frequency selection, not the universal top 100.','sources':[],'speakers':[native_evidence('Mizu','jpn'),native_evidence('GlossaMatik','cmn'),native_evidence('zhoucantd','cmn')],'entries':[]}
 selected_clips={};uses=collections.Counter()
 for lang,dictionary in [('ja',ja),('zh',zh)]:
  available=sentences(lang);tokens={};readings={}
  for sid,sentence in available.items():
   correction=sentence_overrides.get(str(sid))
   if correction:
    sentence['sourceMeaning']=sentence['meaning'];sentence['meaning']=correction['meaning'];sentence['translationCorrection']=correction['reason'];sentence['translationAdapter']='Hibiki'
  for sid,sentence in available.items():
   if lang=='ja':
    entries=[t for t in tokenizer.tokenize(sentence['text']) if not any(part in t.part_of_speech for part in ['固有名詞','記号','接尾','接頭詞'])]
    tokens[sid]={t.base_form if t.base_form!='*' else t.surface:t.surface for t in entries}
    readings[sid]={t.base_form if t.base_form!='*' else t.surface:jaconv.kata2hira(t.reading) for t in entries}
   else:tokens[sid]={t:t for t in jieba.cut(sentence['text'])}
  eligible=[]
  for rank,line in enumerate(source('frequency-'+lang).decode('utf-8').splitlines(),1):
   text,count=line.rsplit(' ',1)
   if text in existing[lang] or text not in dictionary or not re.fullmatch(r'[\u3040-\u30ff\u3400-\u9fffー]+',text):continue
   if lang=='ja' and not any(item['common'] for item in dictionary[text]):continue
   matches=[sid for sid in available if text in tokens[sid]]
   if not matches:continue
   sid=min(matches,key=lambda n:(uses[(lang,n)]*20+abs(len(available[n]['text'])-16),n));sentence=available[sid];uses[(lang,sid)]+=1
   if lang=='ja':
    options=dictionary[text]
    item=min(options,key=lambda item:(item['reading']!=readings[sid][text],not item['common']))
   else:
    context=lazy_pinyin(sentence['text'],style=Style.TONE3,neutral_tone_with_five=True,errors=lambda unknown:list(unknown))
    offset=sentence['text'].index(text);numeric=' '.join(context[offset:offset+len(text)])
    options=dictionary[text]
    item=next((item for item in options if item['readingNumeric'].lower().replace('u:','v')==numeric),options[0])
   item={**item,**overrides[lang].get(text,{})}
   if lang=='zh':
    from pypinyin.contrib.tone_convert import to_tone
    item['reading']=' '.join(to_tone(s.lower().replace('u:','v')) for s in item['readingNumeric'].split())
   word_id=f'{lang}-freq-{rank:04d}';clip_id=f'{lang}-frequency-{sid}'
   reading=item['reading'];meaning=item['meaning']
   if lang=='ja':reading=' '.join(x['hepburn'] for x in romanizer.convert(reading))
   word={'id':word_id,'language':lang,'text':text,'reading':reading,'meaning':meaning,'clipId':clip_id,'exampleClipId':clip_id,'frequencyRank':rank,'frequencyCount':int(count),'frequencySource':SOURCES['frequency-'+lang][0],'dictionarySource':'https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project' if lang=='ja' else 'https://cc-cedict.org/editor/editor.php?handler=Download','dictionaryId':item['dictionaryId']}
   if lang=='ja':word['kana']=item['reading']
   else:word['tones']=[int(re.search(r'[0-5]',s).group())%5 if re.search(r'[0-5]',s) else 0 for s in item['readingNumeric'].split()]
   if tokens[sid][text]!=text:word['note']=f"The sentence uses the inflected form {tokens[sid][text]}."
   output['words'].append(word);eligible.append(word)
   output['expressions'].append({'id':word_id+'-context','language':lang,'clipId':clip_id,'wordIds':[word_id],'usage':sentence['meaning']})
   if clip_id not in selected_clips:
    if lang=='ja':sentence_reading=' '.join(x['hepburn'] for x in romanizer.convert(sentence['text']))
    else:sentence_reading=' '.join(lazy_pinyin(sentence['text'],style=Style.TONE))
    selected_clips[clip_id]={'id':clip_id,'language':lang,'text':sentence['text'],'reading':sentence_reading,'meaning':sentence['meaning'],'category':'Frequent words in context','difficulty':'Beginner' if len(sentence['text'])<20 else 'Intermediate','tags':['sentence','frequency-pack','noncommercial-audio'],'url':'/audio/'+clip_id+'.wav','author':sentence['author'],'source':'https://tatoeba.org/en/sentences/show/'+str(sid),'sources':[{'text':'English translation · CC BY 2.0 FR','url':'https://tatoeba.org/en/sentences/show/'+str(sentence['translationId']),'author':sentence['translationOwner']}],'license':'CC BY-NC 4.0','licenseUrl':'https://creativecommons.org/licenses/by-nc/4.0/','textAuthor':sentence['textOwner'],'textLicense':'CC BY 2.0 FR','textLicenseUrl':'https://creativecommons.org/licenses/by/2.0/fr/','note':'Complete human sentence by a self-identified native speaker. Noncommercial audio; mono PCM conversion. Reading aid is generated from text and is not a verified pronunciation transcript.','annotation':'Listen to the complete sentence. Optional comparison estimates pitch and pace only.'}
   evidence['entries'].append({'wordId':word_id,'rank':rank,'corpusCount':int(count),'dictionaryEntry':item,'matchedSurface':tokens[sid][text],'sentence':sentence,'clipId':clip_id})
   if len(eligible)==100:break
  print(lang,'selected',len(eligible),'max rank',eligible[-1]['frequencyRank'] if eligible else None,'unique sentences',len({w['clipId'] for w in eligible}),flush=True)
  if len(eligible)<100:raise ValueError(f'Only {len(eligible)} eligible words for {lang}; expand licensed sentence coverage before shipping.')
  for index in range(0,100,10):
   group=eligible[index:index+10];expression_ids=[w['id']+'-context' for w in group]
   output['wordSets'].append({'id':f'{lang}-frequency-{index//10+1:02d}','language':lang,'title':f'Frequent words {index+1}–{index+10}','subtitle':'Common vocabulary in native sentences','description':'Ten additional words selected by subtitle frequency, with full native human sentence audio.','wordIds':[w['id'] for w in group],'expressionIds':expression_ids,'situation':'Listen to a complete native sentence.','contextExpressionId':expression_ids[0],'question':'','choices':[],'answer':'','responsePrompt':'Repeat the sentence if you want to practice speaking.','responseExpressionId':expression_ids[0],'responseNote':'Speaking practice is optional.'})
 for word_set in output['wordSets']:
  for obsolete in ['situation','contextExpressionId','question','choices','answer','responsePrompt','responseExpressionId','responseNote']:word_set.pop(obsolete,None)
 for clip_id,clip in selected_clips.items():
  source_sentence=next(entry['sentence'] for entry in evidence['entries'] if entry['clipId']==clip_id)
  if source_sentence.get('translationCorrection'):clip['note']+=' English translation adapted by Hibiki for accuracy; upstream wording and author retained in provenance.'
 output['clips']=list(selected_clips.values())
 if args.download:
  def prepare(clip):
   entry=next(e for e in evidence['entries'] if e['clipId']==clip['id']);sentence=entry['sentence'];target=ROOT/'source-audio'/(clip['id']+'.mp3')
   url='https://tatoeba.org/en/audio/download/'+str(sentence['audioId']);data=download(url,target,2*1024*1024)
   if data[:100].lower().find(b'<html')>=0 or len(data)<1000:raise ValueError('Not an audio response: '+url)
   for item in evidence['entries']:
    if item['clipId']==clip['id']:item['audioSha256']=hashlib.sha256(data).hexdigest();item['downloadUrl']=url
   print('Downloaded',clip['id'],len(data),flush=True)
  with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(prepare,output['clips']))
 for name,(url,_) in SOURCES.items():evidence['sources'].append({'name':name,'url':url,'sha256':hashlib.sha256(source(name)).hexdigest()})
 target=ROOT/'src/frequency-pack.json';target.write_text(json.dumps(output,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 (ROOT/'source-audio/frequency-attribution.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print('Prepared',len(output['words']),'words and',len(output['clips']),'complete native recordings.',flush=True)

if __name__=='__main__':main()
