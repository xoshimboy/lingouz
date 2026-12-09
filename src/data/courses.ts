import type {
  CourseId,
  CourseLesson,
  CourseMeta,
  CourseVocabItem,
} from '../types/courses';
import {
  buildEnglishKonspekt,
  buildEnglishTopicQuestions,
  buildPracticalKonspekt,
  buildPracticalTopicQuestions,
  type EnglishLessonSpec,
} from './courseContentHelpers';
import { ENGLISH_SPECS_0_50 } from './englishContent1';
import { ENGLISH_SPECS_51_100 } from './englishContent2';
import {
  getCapcutSpec,
  getMobilografiyaSpec,
  KOMPYUTER_SPECS,
} from './practicalCoursesContent';

function parseVocabString(raw: string): CourseVocabItem[] {
  return raw
    .split(';')
    .map((pair) => pair.trim())
    .filter(Boolean)
    .map((pair) => {
      const idx = pair.indexOf('=');
      if (idx === -1) return { term: pair, translation: pair };
      return {
        term: pair.slice(0, idx).trim(),
        translation: pair.slice(idx + 1).trim(),
      };
    });
}

const ALL_ENGLISH_SPECS: Record<number, EnglishLessonSpec> = {
  ...ENGLISH_SPECS_0_50,
  ...ENGLISH_SPECS_51_100,
};

// Format: [number, title, videoId | null, vocabString]
const ENGLISH_RAW: Array<[number, string, string | null, string]> = [
  [0, 'Alphabet | Kirish', 'd-fvgkbTED0', "apple=olma; ball=to'p; cat=mushuk; dog=it; egg=tuxum; fish=baliq; girl=qiz; house=uy"],
  [1, 'TO BE VERB', 'n-uTwzzVnsg', "I=men; you=sen; he=u (erkak); she=u (ayol); it=u (narsa); we=biz; they=ular; am/is/are=bo'lmoq"],
  [2, 'TO BE VERB: Question Forms', '0Gi1DknYo5A', 'where=qayerda; who=kim; what=nima; why=nega; when=qachon; how=qanday; name=ism; age=yosh'],
  [3, 'Present Continuous Tense', 'MsrT1z4EuOg', "run=yugurmoq; read=o'qimoq; write=yozmoq; eat=yemoq; drink=ichmoq; sleep=uxlamoq; watch=tomosha qilmoq; listen=tinglamoq"],
  [4, 'Present Continuous Questions', 'erJ1qmuZW6Q', "study=o'rganmoq; work=ishlamoq; cook=pishirmoq; sing=kuylmoq; dance=raqsga tushmoq; play=o'ynamoq; wait=kutmoq; talk=gaplashmoq"],
  [5, 'Present Simple Tense', 'IL_008MAgwQ', "every day=har kuni; always=doim; usually=odatda; often=tez-tez; sometimes=ba'zan; never=hech qachon; morning=ertalab; evening=kechqurun"],
  [6, 'Present Simple Negative', 'EmWHDcJKLbE', "don't=...maydi; doesn't=...maydi (he/she/it); like=yoqtirmoq; want=xohlamoq; need=kerak bo'lmoq; know=bilmoq; live=yashamoq; speak=gapirmoq"],
  [7, 'Present Simple Questions', '6icIxa75PcY', "do/does=...mi (yordamchi fe'l); drive=haydamoq; go=bormoq; come=kelmoq; have=ega bo'lmoq; meet=uchrashmoq; use=ishlatmoq; start=boshlamoq"],
  [8, 'Present Simple and Present Continuous', '3_-U78SzHVI', 'now=hozir; today=bugun; at the moment=hozirda; currently=hozirgi paytda; habit=odat; temporary=vaqtinchalik; permanent=doimiy; right now=aynan hozir'],
  [9, 'I have got ... and I have ...', '4-afuqA10t4', "family=oila; brother=aka/uka; sister=opa/singil; car=mashina; phone=telefon; friend=do'st; pet=uy hayvoni; book=kitob"],
  [10, 'Past Simple', '6A7n5RKFa2c', "yesterday=kecha; last week=o'tgan hafta; ago=oldin; walk=yurmoq; visit=tashrif buyurmoq; call=qo'ng'iroq qilmoq; help=yordam bermoq; clean=tozalamoq"],
  [11, 'Past Simple 2', 'sY2b-mj76h8', "go-went=bormoq; see-saw=ko'rmoq; eat-ate=yemoq; buy-bought=sotib olmoq; take-took=olmoq; come-came=kelmoq; get-got=olmoq; make-made=yasamoq"],
  [12, 'Past Simple Negative and Questions', 'XfLqJNHSdZU', "did=...di (yordamchi fe'l); didn't=...madi; stay=qolmoq; leave=ketmoq; arrive=yetib kelmoq; finish=tugatmoq; forget=unutmoq; remember=eslamoq"],
  [13, 'Past Continuous', 't_7oBHw-k-o', "was/were=edi; raining=yomg'ir yog'ayotgan; sleeping=uxlayotgan; cooking=pishirayotgan; reading=o'qiyotgan; watching=tomosha qilayotgan; driving=haydayotgan; talking=gaplashayotgan"],
  [14, 'Past Simple and Past Continuous', '0CBcD06Jk7U', "suddenly=to'satdan; while=...paytida; when=qachonki; during=davomida; fall=yiqilmoq; ring=jiringlamoq; happen=sodir bo'lmoq; notice=payqamoq"],
  [15, 'Present Perfect', 'Ew9OR6q6GW8', 'ever=hech qachon (savolda); never=hech qachon; already=allaqachon; just=hozirgina; yet=hali; recently=yaqinda; experience=tajriba; travel=sayohat qilmoq'],
  [16, 'Present Perfect', '54Xj_PcwlIY', "since=...dan beri; for=davomida; lately=so'nggi paytlarda; so far=hozirgacha; finish=tugatmoq; lose=yo'qotmoq; find=topmoq; break=sindirmoq"],
  [17, 'Present Perfect', 'xk6Nf-L1OYM', "been=bo'lgan; gone=ketgan; seen=ko'rgan; done=qilgan; taken=olgan; written=yozgan; known=bilgan; given=bergan"],
  [18, 'Present Perfect', 'FJ8XZiOFn98', "change=o'zgarmoq; grow=o'smoq; improve=yaxshilanmoq; learn=o'rganmoq; become=bo'lmoq; build=qurmoq; win=yutmoq; lose=yutqazmoq"],
  [19, 'For Since Ago', 'j1bsFkoflsY', 'for two hours=ikki soat davomida; since Monday=dushanbadan beri; ago=oldin; year=yil; month=oy; week=hafta; hour=soat; minute=daqiqa'],
  [20, 'Present Perfect va Past Simple', 'f9chNIPYs18', "yesterday=kecha; last year=o'tgan yil; this week=shu hafta; today=bugun; recently=yaqinda; in 2020=2020-yilda; already=allaqachon; yet=hali"],
  [21, 'Passive Voice', 'M2yBOEKH5AA', 'made=yasalgan; built=qurilgan; written=yozilgan; invented=ixtiro qilingan; discovered=kashf etilgan; sold=sotilgan; cleaned=tozalangan; broken=singan'],
  [22, 'Passive Voice', 'idPtxgnyYdo', "by=...tomonidan; was born=tug'ilgan; is spoken=gapiriladi; was stolen=o'g'irlangan; repaired=ta'mirlangan; painted=bo'yalgan; delivered=yetkazilgan; invited=taklif qilingan"],
  [23, 'Present Past Tenses', null, "tense=zamon; present=hozirgi; past=o'tgan; verb=fe'l; subject=ega; object=to'ldiruvchi; sentence=gap; rule=qoida"],
  [24, 'Regular and Irregular Verbs', 'YUiQNv3ihT4', "bring-brought=olib kelmoq; think-thought=o'ylamoq; teach-taught=o'rgatmoq; catch-caught=tutmoq; sell-sold=sotmoq; tell-told=aytmoq; write-wrote=yozmoq; drink-drank=ichmoq"],
  [25, 'I used to ...', 'z_gZh4bqGwU', "used to=...ar edi; childhood=bolalik; before=oldin; once=bir paytlar; no longer=endi emas; habit=odat; past=o'tmish; change=o'zgarish"],
  [26, 'What are you doing tomorrow?', '_ZiJ7TkNQKI', 'tomorrow=ertaga; next week=kelasi hafta; tonight=bugun kechqurun; plan=reja; meeting=uchrashuv; appointment=belgilangan uchrashuv; weekend=dam olish kunlari; party=ziyofat'],
  [27, "I'm going to ...", 'H1gZ_EWC2zA', "going to=...moqchi; intend=niyat qilmoq; decide=qaror qilmoq; prepare=tayyorlanmoq; buy=sotib olmoq; travel=sayohat qilmoq; visit=borib ko'rmoq; soon=tez orada"],
  [28, 'Future Tenses', '49MkAq6fdSA', "will=...adi; shall=...aylik; promise=va'da; offer=taklif; probably=ehtimol; maybe=balki; think=o'ylamoq; hope=umid qilmoq"],
  [29, 'Future tenses', '01WnNY0C-cg', 'if=agar; when=qachonki; unless=agar ...masa; as soon as=...ishi bilanoq; before=oldin; until=...gacha; future=kelajak; prediction=bashorat'],
  [30, 'Modal verbs', 'Lta1sfBIXCY', 'can=qila olmoq; could=qila olardi; may=mumkin; might=ehtimol; ability=qobiliyat; permission=ruxsat; possible=mumkin; impossible=mumkin emas'],
  [31, 'Modal verbs', 'lSakX0FIkgg', 'must=majbur; should=kerak; ought to=lozim; advice=maslahat; obligation=majburiyat; necessary=zarur; allowed=ruxsat etilgan; forbidden=taqiqlangan'],
  [32, '(Tez orada)', null, "lesson=dars; soon=tez orada; coming=keladigan; new=yangi; video=video; watch=tomosha qilmoq; learn=o'rganmoq; practice=mashq qilmoq"],
  [33, 'Modal verbs', '0PjvlBq5S5o', "could you=...ib bera olasizmi; would you mind=qarshi bo'lmaysizmi; ask=so'ramoq; permission=ruxsat; refuse=rad etmoq; accept=qabul qilmoq; offer=taklif; suggest=taklif qilmoq"],
  [34, 'I have to ...', 'qgdclNoDQIs', "have to=majbur bo'lmoq; don't have to=shart emas; must=majbur; job=ish; homework=uy vazifasi; early=erta; late=kech; rule=qoida"],
  [35, 'Would you like ... ?', 'YmwBmwFp4Qg', 'would like=xohlardim; coffee=qahva; tea=choy; water=suv; menu=menyu; order=buyurtma; bill=hisob; waiter=ofitsiant'],
  [36, 'There is vs There are', '8W-7SdxjfaM', "there is=...bor (birlik); there are=...bor (ko'plik); table=stol; chair=stul; window=deraza; door=eshik; room=xona; street=ko'cha"],
  [37, 'There was vs There were', 'rLCHWbLOIsA', "there was=...bor edi; there were=...bor edi (ko'plik); last night=kecha kechqurun; empty=bo'sh; full=to'la; crowd=olomon; noise=shovqin; yesterday=kecha"],
  [38, 'It...', 'stCZZfcZhv4', "it's=bu; weather=ob-havo; sunny=quyoshli; cloudy=bulutli; cold=sovuq; hot=issiq; time=vaqt; distance=masofa"],
  [39, "I'm vs I do", 'lvPq2yF1WQY', "I'm working=ishlayapman; I work=ishlayman; job=kasb; hobby=sevimli mashg'ulot; busy=band; free=bo'sh; right now=aynan hozir; usually=odatda"],
  [40, 'Question forms in tenses', 'g4yMlH3QZmE', "auxiliary=yordamchi fe'l; question=savol; answer=javob; negative=inkor; positive=tasdiq; subject=ega; object=to'ldiruvchi; word order=so'z tartibi"],
  [41, 'Too / either / Neither do / So am I', 'EwTazaFX6LY', "too=ham (tasdiq); either=ham (inkor); neither=na...na; so=ham; agree=rozi bo'lmoq; disagree=rozi bo'lmaslik; same=bir xil; different=boshqacha"],
  [42, "Haven't / Don't / Isn't", '13Kz9f9sEhY', "haven't=...ganim yo'q; don't=...maydi; isn't=emas; aren't=emas (ko'plik); doesn't=...maydi; wasn't=emas edi; weren't=emas edi (ko'plik); didn't=...madi"],
  [43, 'Have you ... ? / Do they ... ?', 'rsijLLBLRsU', "yes=ha; no=yo'q; I do=ha, qilaman; I have=ha, qilganman; they do=ha, ular qiladi; I am=ha, shundayman; short answer=qisqa javob; question=savol"],
  [44, 'Who saw you vs Who did you see', '4mrLSvN_Qs4', "who=kim; whom=kimni; whose=kimning; see=ko'rmoq; call=chaqirmoq; meet=uchratmoq; hit=urmoq; know=bilmoq"],
  [45, 'What is it like?', 'yBZTL6Kssck', "like=o'xshash; look like=o'xshamoq; describe=tasvirlamoq; weather=ob-havo; person=odam; place=joy; appearance=tashqi ko'rinish; character=xarakter"],
  [46, 'What? Which? How?', 'PE7fkwAxH-Y', 'what=nima; which=qaysi; how=qanday; how much=qancha; how many=nechta; how old=necha yoshda; how often=qanchalik tez-tez; how long=qancha vaqt'],
  [47, 'How long does it take?', 'ltNsnrk7774', 'take=vaqt olmoq; hour=soat; minute=daqiqa; long=uzoq; distance=masofa; journey=safar; fly=uchmoq; walk=piyoda yurmoq'],
  [48, 'Do you know where ... ?', '-ZRsTNWQYI4', "know=bilmoq; wonder=qiziqmoq; where=qayerda; when=qachon; what time=soat nechada; why=nega; whether=...yoki yo'qligini; tell me=menga ayt"],
  [49, 'She said that', 'Bf5vZP4ckyU', "say=demoq; tell=aytmoq; ask=so'ramoq; reply=javob bermoq; explain=tushuntirmoq; report=xabar bermoq; mention=eslatib o'tmoq; promise=va'da bermoq"],
  [50, 'Work vs working', 'f5RX9iNt-_Y', "work=ish/ishlamoq; working=ishlayotgan; worker=ishchi; job=kasb; career=martaba; employee=xodim; boss=xo'jayin; office=ofis"],
  [51, 'I want to do vs I enjoy doing', 'KaZDD-rG-h8', "want=xohlamoq; enjoy=zavqlanmoq; love=yaxshi ko'rmoq; hate=yomon ko'rmoq; prefer=afzal ko'rmoq; mind=qarshi bo'lmoq; finish=tugatmoq; avoid=chetlanmoq"],
  [52, 'I told you to ...', 'eetqsi6CkZQ', "tell=aytmoq; ask=so'ramoq; advise=maslahat bermoq; order=buyurmoq; allow=ruxsat bermoq; invite=taklif qilmoq; remind=eslatmoq; want=xohlamoq"],
  [53, 'I went to the shop to ...', 'rCPRlThNmOI', "to=...uchun (maqsad); shop=do'kon; buy=sotib olmoq; get=olmoq; pick up=olib ketmoq; market=bozor; pharmacy=dorixona; bank=bank"],
  [54, 'Go to / Go on / Go for', 'S0db9gFaGdQ', "go on holiday=ta'tilga chiqmoq; go for a run=yugurishga chiqmoq; go shopping=xarid qilgani bormoq; go by bus=avtobusda bormoq; go out=tashqariga chiqmoq; go home=uyga bormoq; go abroad=chet elga bormoq; go back=qaytmoq"],
  [55, 'Get a letter / Get a job', 'y4TBbP2K9d4', 'get a letter=xat olmoq; get a job=ish topmoq; get tired=charchamoq; get up=turmoq; get home=uyga yetib kelmoq; get better=yaxshilanmoq; get angry=jahli chiqmoq; get married=turmush qurmoq'],
  [56, 'Do vs Make', 'bDf7xZyicxM', 'do homework=uy vazifasini qilmoq; do exercise=mashq qilmoq; do the dishes=idish yuvmoq; make a cake=tort pishirmoq; make a mistake=xato qilmoq; make money=pul topmoq; make coffee=qahva tayyorlamoq; make a decision=qaror qabul qilmoq'],
  [57, 'Have or Have got', 'oNW6JV8yMDs', "have breakfast=nonushta qilmoq; have lunch=tushlik qilmoq; have a shower=dush qabul qilmoq; have a rest=dam olmoq; have fun=maza qilmoq; have a party=ziyofat qilmoq; have a cold=shamollamoq; have a look=qarab ko'rmoq"],
  [58, 'Pronouns', 'FLUwRWhGZcc', "me=menga; you=senga; him=unga (erkak); her=unga (ayol); us=bizga; them=ularga; myself=o'zim; yourself=o'zing"],
  [59, 'Pronouns', '3OwiFP-eTmE', "myself=o'zim; himself=o'zi (erkak); herself=o'zi (ayol); ourselves=o'zimiz; themselves=o'zlari; each other=bir-birini; reflexive=qaytma; enjoy yourself=maza qiling"],
  [60, "Whose is this? It's mine.", 'yRJmaCGmaDg', "whose=kimning; mine=meniki; yours=seniki; his=uniki (erkak); hers=uniki (ayol); ours=bizniki; theirs=ularniki; belong=tegishli bo'lmoq"],
  [61, 'Pronouns Part 1', 'khlpr-PjsCo', 'my=mening; your=sening; his=uning (erkak); her=uning (ayol); its=uning (narsa); our=bizning; their=ularning; possessive=egalik'],
  [62, 'Pronouns Part 2', 'w4e2YVU5vbk', 'this=bu; that=u; these=bular; those=ular; one=bitta; some=bir oz; any=biror; other=boshqa'],
  [63, "-ning kelishik qo'shimchasi", 'FmFilejfH00', "'s=...ning; Tom's book=Tomning kitobi; the boss's office=xo'jayinning ofisi; parents'=ota-onalarning; owner=egasi; belong=tegishli; friend's=do'stning; brother's=akaning"],
  [64, 'A and an articles', '9cO0taZ6zLA', 'a=bitta; an=bitta (unlidan oldin); vowel=unli harf; consonant=undosh harf; apple=olma; umbrella=soyabon; hour=soat; university=universitet'],
  [65, 'Singular and Plural nouns', '8cEmTtO6mDE', "singular=birlik; plural=ko'plik; boy-boys=o'g'il bola; box-boxes=quti; child-children=bola; man-men=erkak; woman-women=ayol; foot-feet=oyoq"],
  [66, 'Countable and Uncountable nouns', 'q5rWCTq47iU', "countable=sanaladigan; uncountable=sanalmaydigan; water=suv; milk=sut; bread=non; rice=guruch; money=pul; information=ma'lumot"],
  [67, 'Countable and Uncountable nouns', 'EVdjIIbRkrI', "furniture=mebel; advice=maslahat; news=yangilik; luggage=yuk; sugar=shakar; salt=tuz; a piece of=bir bo'lak; a bottle of=bir shisha"],
  [68, 'A vs The | Articles', '49RNu3zbR5U', 'the=aniq artikl; first mention=birinchi tilga olish; second mention=ikkinchi marta; only=yagona; sun=quyosh; moon=oy; sky=osmon; world=dunyo'],
  [69, 'The article', 'dOp6p--WgS4', 'the best=eng yaxshi; the same=xuddi shu; the sea=dengiz; the river=daryo; the hotel=mehmonxona; the cinema=kinoteatr; the bank=bank; the police=politsiya'],
  [70, 'Go to work vs Go home', 'io7vw34DGio', 'go to work=ishga bormoq; go home=uyga bormoq; go to school=maktabga bormoq; go to bed=yotmoq; go to hospital=kasalxonaga bormoq; go to prison=qamoqqa tushmoq; at work=ishda; at home=uyda'],
  [71, 'When NOT to use "the"', 'S_YCCGK-Zxc', 'breakfast=nonushta; lunch=tushlik; dinner=kechki ovqat; school=maktab; university=universitet; church=cherkov; prison=qamoqxona; hospital=kasalxona'],
  [72, 'Names of places', null, "city=shahar; country=mamlakat; street=ko'cha; park=bog'; river=daryo; mountain=tog'; lake=ko'l; island=orol"],
  [73, 'That/This/Those/These', 'rKJQv8Vquuc', 'this=bu; that=u; these=bular; those=ular; here=bu yerda; there=u yerda; near=yaqin; far=uzoq'],
  [74, 'One vs Ones', 'ddC4HqzPevA', 'one=bittasi; ones=bir nechtasi; which one=qaysi biri; the red one=qizili; the big ones=kattalari; new=yangi; old=eski; other=boshqa'],
  [75, 'Some vs Any', 'RCC6J4wlw9Q', 'some=bir oz; any=biror; some water=bir oz suv; any questions=biror savol; offer=taklif; request=iltimos; anything=biror narsa; something=nimadir'],
  [76, 'No + any / No / None', 'eA1grZkCozU', "no=hech; none=hech biri; not any=birorta ham emas; no one=hech kim; nothing=hech narsa; nowhere=hech qayerda; nobody=hech kim; empty=bo'sh"],
  [77, 'Not+anybody vs Nobody', 'Jza-8IOZsM8', 'anybody=kimdir; nobody=hech kim; anyone=biror kishi; no one=hech kim; everybody=hamma; somebody=kimdir; person=shaxs; people=odamlar'],
  [78, 'Somebody/Anything/Nowhere', 'Q8huffFVv70', 'something=nimadir; anything=biror narsa; nothing=hech narsa; everything=hamma narsa; somewhere=qayerdadir; anywhere=biror joyda; nowhere=hech qayerda; everywhere=hamma joyda'],
  [79, 'Every vs All', 'waJTRVrGtNM', "every=har; all=hamma; everyone=har bir kishi; every day=har kuni; all day=kun bo'yi; all the time=doim; whole=butun; each=har bir"],
  [80, 'All/Most/Some/Any', 'NAaBhYgOvzQ', "all=hammasi; most=ko'pchilik; some=ba'zi; any=biror; none=hech biri; half=yarmi; many=ko'p; few=kam"],
  [81, 'Both / Either / Neither', '0uU9VH2p67Y', 'both=ikkalasi; either=biri; neither=hech biri; two=ikki; pair=juft; choose=tanlamoq; option=variant; between=orasida'],
  [82, 'A lot / Much / Many', 'TloXXwIeSMo', "a lot of=ko'p; much=ko'p (sanalmaydigan); many=ko'p (sanaladigan); too many=juda ko'p (sanaladigan); too much=juda ko'p (sanalmaydigan); how much=qancha; how many=nechta; plenty=mo'l"],
  [83, 'A little vs A few', 'iFTrQy_3-O8', 'a little=ozgina; little=juda oz; a few=bir nechta; few=juda kam; some=bir oz; enough=yetarli; less=kamroq; fewer=kamroq (sanaladigan)'],
  [84, 'Adjectives', 'OaPMtoGixBs', 'big=katta; small=kichik; beautiful=chiroyli; ugly=xunuk; fast=tez; slow=sekin; easy=oson; difficult=qiyin'],
  [85, 'Adverbs', 'rDdj4I2FSZg', 'quickly=tez; slowly=sekin; carefully=ehtiyotkorlik bilan; well=yaxshi; badly=yomon; hard=qattiq; late=kech; early=erta'],
  [86, 'Old vs Older', 'pcjGsmbDc3o', 'old=eski/keksa; older=keksaroq; bigger=kattaroq; smaller=kichikroq; faster=tezroq; slower=sekinroq; taller=balandroq; shorter=pastroq'],
  [87, 'Older / More expensive than...', 'p091YqwUMWY', "expensive=qimmat; cheap=arzon; more=ko'proq; less=kamroq; interesting=qiziqarli; boring=zerikarli; important=muhim; dangerous=xavfli"],
  [88, 'Not as... as', 'aHd3KbWPzoM', "as...as=...dek; not as big as=...chalik katta emas; same as=...bilan bir xil; different from=...dan farqli; similar=o'xshash; equal=teng; than=...dan; like=...dek"],
  [89, 'The oldest / The most expensive', 'XRqG17D0zVw', 'the best=eng yaxshi; the worst=eng yomon; the biggest=eng katta; the tallest=eng baland; the most beautiful=eng chiroyli; the cheapest=eng arzon; the fastest=eng tez; the youngest=eng yosh'],
  [90, 'Enough', null, 'enough=yetarli; not enough=yetarli emas; money=pul; time=vaqt; big enough=yetarlicha katta; old enough=yetarlicha katta (yosh); good enough=yetarlicha yaxshi; too=juda'],
  [91, 'Too', 'Z0Zqo-LfmSg', "too=juda (ortiqcha); too hot=juda issiq; too big=juda katta; too small=juda kichik; too expensive=juda qimmat; too late=juda kech; too far=juda uzoq; too much=juda ko'p"],
  [92, 'Word order 1', 'hSlJmfz4hUw', "subject=ega; verb=fe'l; object=to'ldiruvchi; adverb=ravish; place=joy; time=vaqt; always=doim; usually=odatda"],
  [93, 'Word order 2', 'QaNWQkzDZyo', 'also=ham; only=faqat; just=shunchaki; even=hatto; never=hech qachon; often=tez-tez; quite=ancha; really=haqiqatan'],
  [94, 'Still vs Yet', '7aG3-5hKaDY', 'still=hali ham; yet=hali; already=allaqachon; any more=endi; no longer=endi emas; again=yana; just=hozirgina; soon=tez orada'],
  [95, 'Give me.. / Give it to...', 'yJ4YCzrfSVE', 'give=bermoq; send=yubormoq; show=ko\'rsatmoq; bring=olib kelmoq; lend=qarzga bermoq; borrow=qarzga olmoq; pass=uzatmoq; tell=aytmoq'],
  [96, 'At / On / In', 'UR-5WGOz6BQ', "at 5 o'clock=soat beshda; on Monday=dushanbada; in summer=yozda; in the morning=ertalab; at night=kechasi; at the weekend=dam olish kunlari; in 2020=2020-yilda; on my birthday=tug'ilgan kunimda"],
  [97, 'From... to, Until, Since, For', 'lwpu0ZAVQBg', 'from=...dan; to=...gacha; until=...gacha; since=...dan beri; for=davomida; by=...ga qadar; between=orasida; during=davomida'],
  [98, 'Before, After, During, While', 'DPof4n7-yjo', 'before=oldin; after=keyin; during=davomida; while=...paytida; when=qachonki; until=...gacha; as soon as=...ishi bilanoq; then=keyin'],
  [99, 'In / At (Places)', '-kRhiZzOuiA', "in=ichida; at=-da; at home=uyda; at school=maktabda; at the station=bekatda; in the city=shaharda; in bed=to'shakda; at the airport=aeroportda"],
  [100, 'In / At / On (places 2)', 'v6PALjmaoAs', 'on the wall=devorda; on the floor=polda; on the table=stolda; in the corner=burchakda; at the top=tepada; at the bottom=pastda; next to=yonida; opposite=qarshisida'],
];

const CAPCUT_VOCAB_POOL: CourseVocabItem[] = parseVocabString(
  "clip=klip; timeline=vaqt chizig'i; trim=kesmoq; split=bo'lmoq; transition=o'tish; effect=effekt; filter=filtr; keyframe=kalit kadr; speed=tezlik; subtitle=titr; caption=izoh matn; audio=audio; voiceover=ovoz yozish; background music=fon musiqasi; export=eksport; resolution=ruxsat (sifat); template=shablon; overlay=ustma qatlam; mask=niqob; chroma key=xroma-key; text=matn; sticker=stiker; zoom=yaqinlashtirish; reverse=teskari; freeze frame=to'xtatilgan kadr"
);

// Exact YouTube oEmbed titles fetched for all 39 CapCut lessons
const CAPCUT_RAW: Array<[number, string, string]> = [
  [1, '70s-DXpFIkw', 'CapCut da montaj qilish'],
  [2, 'PfypsVQ3-9Y', 'CapCutda montaj. "Edit" funksiyalari'],
  [3, 'YqCy17ZawMA', 'Kontentlar uchun bepul videolar yuklash'],
  [4, 'lC3eOOtIhYU', 'Videoda musiqa bilan ishlash'],
  [5, 'YKSUw5MATQY', 'Videodagi ovozlarni sozlash'],
  [6, 'iu24KPsFGUg', 'Yozuvlardan audio tayyorlash'],
  [7, 'fyCqfEkop8I', 'Videoda yozuvlardan foydalanish'],
  [8, 'BeVGFkti9tk', 'Har xil stildagi matnlar hosil qilish'],
  [9, 'a6Sl31arfjI', 'Keyframes. Kadr va elementlarni harakatlantirish'],
  [10, 'W2eHVwd4C-Y', "Transitions (O'tish effektlari)"],
  [11, 'DxRgUKA3xvY', 'Layers (Qatlamlar bilan ishlash)'],
  [12, 'eh6hcO6J1us', 'Video effektlar'],
  [13, 'tuEAQ4JKDYs', '"Remove background" (Fonni o\'chirish)'],
  [14, 'Wtskyw27lO8', 'Video effects — video yasaymiz'],
  [15, 'XBtRWScCzwg', 'Body effects — videolarni yanada qiziqarli qilish'],
  [16, 'HAnc5e-pUtU', 'Multikli video — Body effects'],
  [17, 'JxfESbDrXGE', 'Yuzga blur maska (Body effects)'],
  [18, 'A0v3q_8POiE', "AI rasmlar o'zgartirish"],
  [19, 'zvuLBteODMc', 'Harakatli rasmlar'],
  [20, 'Q_6-UYg6Oz4', 'Videolarda filtrlar ishlatish'],
  [21, 'dc4aeAXjHHo', "Adjust — rangni qo'lda sozlash"],
  [22, 'ELMC6Byry2Y', 'CapCut da video yasaymiz (amaliyot)'],
  [23, 'dfrnHSDhfyE', 'Cinematic video: tabiat syomkasi va CapCut montaj'],
  [24, 'dSrdmJtMjR0', 'Green text transition — trend video yasash'],
  [25, 'k5c7MoMRWr4', 'Videoda animatsion stikerlar'],
  [26, 'FsR6FmDyhgM', 'Tayyor animatsiyalardan foydalanish'],
  [27, 'NP2Fg2rASLI', "VN vs CapCut: Audio qo'shish"],
  [28, '0wqA-IAYrLk', 'Amaliyot ishi: video yasaymiz'],
  [29, 'RFTk2WzOhiA', 'CapCut trend video yasaymiz'],
  [30, 'a8x4ynFxxXI', 'Trend video: "Then and now" effekti'],
  [31, '9slXRHFLGzU', 'Savol-javob: CapCut montaj sirlari 1'],
  [32, '2XzJIOJc8TE', 'Tabiat manzarasini videoga olish va montaj'],
  [33, '5ktT-1GZwfU', 'Savol-javob: CapCut montaj sirlari 2'],
  [34, 'RcQOqMvCZ6o', 'CapCut Pro imkoniyatlari haqida'],
  [35, 'Ldjx0HjpQH0', 'CapCut trend video montaj (1-uslub)'],
  [36, 'r17mL2p6FHk', 'CapCut oson trend video montaj (2-uslub)'],
  [37, 'MM6tT_4-miA', 'CapCutda trend 3 talik video yasash'],
  [38, 'nDDgsbkz01Y', 'Bitta kadrda 2 ta obyekt (Clone Effect)'],
  [39, 'w-bfYMdoakE', 'Darslarni qanday tayyorlaymiz: CapCut montaj sirlari'],
];

const MOBILOGRAFIYA_VOCAB_POOL: CourseVocabItem[] = parseVocabString(
  "shot=kadr; frame=ramka; composition=kompozitsiya; rule of thirds=uchdan bir qoidasi; focus=fokus; exposure=ekspozitsiya; light=yorug'lik; angle=rakurs; zoom=yaqinlashtirish; stabilization=barqarorlashtirish; tripod=shtativ; lens=obyektiv; resolution=ruxsat (sifat); fps=soniyadagi kadrlar; portrait mode=portret rejimi; landscape=gorizontal; vertical=vertikal; HDR=HDR; flash=chaqnoq; grid=to'r; editing=tahrirlash; background=fon; close-up=yaqin plan; wide shot=umumiy plan"
);

// Exact YouTube oEmbed titles fetched for all 22 Mobilografiya lessons
const MOBILOGRAFIYA_RAW: Array<[number, string, string]> = [
  [1, '76gStx4fDKU', 'Mobilografiya kursi: 0 dan Pro gacha'],
  [2, 'fA9TWfwc-HI', "iPhone'ni kamerasi uchun sotib olmang"],
  [3, '3gmfC5BwvbU', 'Buni bilmasangiz, chiroyli video ololmaysiz'],
  [4, 'OFUBwIxN4Sc', "iPhone'ni pro kameraga aylantirish siri"],
  [5, 'd6wFkoq7HhQ', "iPhone'ni kino kamerasiga aylantiradigan 3 narsa"],
  [6, 'e9hdRKhUTHY', 'Videolaringiz rangini yangi darajaga olib chiqing'],
  [7, '0bietLYE4SY', 'Telefon bilan 11 daqiqada kino video olish'],
  [8, 'd7nfpsJfvBw', 'Mikrofon qanday ishlashini bilmasdan yaxshi video ololmaysiz'],
  [9, 'gJsKF7zTq10', "Videolaringiz ko'p ko'rilmayaptimi? Mikrofon tanlash"],
  [10, '8FyrRUMj-II', 'Telefonga sifatli ovoz yozish siri'],
  [11, '_fvF3JvsR6I', 'Mikrofonsiz sifatli ovoz yozish — sinxron va delay'],
  [12, 'DpZW5Nr-7vQ', 'Ovozni montaj qilish va SFX ishlatish siri'],
  [13, 'c7x5hiZ4VS4', "Bu bo'lmasa, video olmang"],
  [14, 'B9eiuj20lbo', "Arzimagan chiroq sotib olmaslik uchun muhim qo'llanma"],
  [15, 'vt4nJSfbZJ4', 'Uydan turib studiodek video olish'],
  [16, '6alRB_YMA_U', "Chiroqlarsiz KINO video olish yo'li"],
  [17, 's6jNfsQi9qk', "Video rangi sariqroq yoki ko'kroq chiqsa nima qilish kerak"],
  [18, 'Gl5HO_CdE8o', "Stabilizatordan to'g'ri foydalanish"],
  [19, 'l7YDM-lS9no', "Hamma pro mobilografda bo'ladigan vosita"],
  [20, 'Z7UGN6lMTTs', "Video uchun eng zo'r 3 ta shtativ va 1 ta yomoni"],
  [21, 'S4JWWpFwP7o', 'Quyoshda video olishdan oldin telefonga buni taqing'],
  [22, 'Hsqj7Gp0aIk', "Telefoningiz xotirasi to'lib qolsa nima qilish kerak?"],
];

const KOMPYUTER_RAW: Array<[number, string, string, string]> = [
  [1, 'Kirish', 'LOILhVX8abw', 'computer=kompyuter; keyboard=klaviatura; mouse=sichqoncha; screen=ekran; file=fayl'],
  [2, "Yuzaga kelishi mumkin bo'lgan muammolar", 'bQAheQuQSlA', 'virus=virus; error=xato; freeze=qotib qolmoq; restart=qayta ishga tushirish; update=yangilash'],
  [3, 'Kompyuter nimalardan iborat', 'V7WbFvlr-Io', 'processor=protsessor; RAM=operativ xotira; hard disk=qattiq disk; monitor=monitor; motherboard=ona plata'],
  [4, 'Vazifalar paneli', 'NN-uZ-qT7o8', 'taskbar=vazifalar paneli; start menu=boshlash menyusi; icon=belgi; notification=bildirishnoma; window=oyna'],
  [5, 'Ish stoli', 'haTH7IiUwzk', 'desktop=ish stoli; shortcut=yorliq; folder=papka; wallpaper=fon rasmi; recycle bin=savat'],
  [6, "Mening kompyuterim bo'limi", 'eZSR9wJFfhc', "drive=disk; storage=xotira; properties=xususiyatlar; partition=bo'lim; flash drive=fleshka"],
  [7, 'Ilovalar', 'Rm-nxLguXZw', "application=ilova; install=o'rnatmoq; uninstall=o'chirmoq; program=dastur; settings=sozlamalar"],
  [8, 'Chrome Brauzeri Disk', 'CfAnWpAnbnI', "browser=brauzer; tab=yorliq (tab); bookmark=xatcho'p; history=tarix; download=yuklab olish"],
  [9, "Brauzer qo'shimchalari", 'znQMP94p3Nk', "extension=kengaytma; add-on=qo'shimcha; plugin=plagin; enable=yoqmoq; disable=o'chirmoq"],
  [10, 'Matn tahrirchisi', '_2mfjKTUjQQ', 'text editor=matn tahrirchisi; font=shrift; bold=qalin; italic=qiya; paragraph=abzats'],
  [11, 'Jadvallar bilan ishlash 1-qism', 'WT-8pzk_tu4', 'table=jadval; cell=katak; row=qator; column=ustun; formula=formula'],
  [12, 'Jadvallar bilan ishlash 2-qism', 'LUrw07wqV4U', "sum=yig'indi; average=o'rtacha; chart=diagramma; sort=saralash; filter=filtr"],
  [13, 'Jadvallar bilan ishlash 3-qism', 'tWRelYLqX4o', 'merge=birlashtirmoq; format=format; border=chegara; range=diapazon; function=funksiya'],
  [14, 'Jadvallar bilan ishlash 4-qism', 'oB56KYZdFsg', "data=ma'lumot; share=ulashmoq; print=chop etmoq; save=saqlamoq; export=eksport"],
  [15, 'Google forms 1-qism', 'KbEQw9cVmTY', "form=shakl; question=savol; answer=javob; response=natija (javob); survey=so'rovnoma"],
  [16, 'Google forms 2-qism', 'C4XDFtf7ZPA', 'quiz=viktorina; required=majburiy; link=havola; settings=sozlamalar; results=natijalar'],
  [17, 'Google slides', '7H--O42yIS0', 'slide=slayd; presentation=taqdimot; theme=mavzu; animation=animatsiya; template=shablon'],
  [18, 'Telegram 1-qism', 'qnmDSZlmD-M', 'message=xabar; chat=suhbat; contact=kontakt; profile=profil; username=foydalanuvchi nomi'],
  [19, 'Telegram 2-qism', 'HC_g6K9V6KY', "forward=yo'naltirmoq; reply=javob bermoq; pin=mahkamlamoq; mute=ovozsiz qilmoq; archive=arxiv"],
  [20, 'Telegram guruhlar bilan ishlash', 'j8F8ZCZgRxg', "group=guruh; admin=admin; member=a'zo; invite=taklif qilmoq; permissions=ruxsatlar"],
  [21, 'Muhim qoidalar', 'jHKP5WnUY5s', 'rule=qoida; spam=spam; privacy=maxfiylik; password=parol; security=xavfsizlik'],
  [22, 'Kanal bilan ishlash', '0GDFixCfomI', 'channel=kanal; subscriber=obunachi; post=post; comment=izoh; link=havola'],
  [23, 'Layfxaklar', '15jkpnQGlVY', 'lifehack=layfxak; shortcut=tez tugma; tip=maslahat; trick=hiyla; save time=vaqtni tejash'],
  [24, 'Botlar bilan ishlash 1-qism', 'Ip_NPP8cMlY', 'bot=bot; command=buyruq; start=boshlash; menu=menyu; token=token'],
  [25, 'Botlar bilan ishlash 2-qism', 'fS1zi-qTBY8', "automation=avtomatlashtirish; BotFather=BotFather; keyboard=tugmalar; notification=bildirishnoma; subscribe=obuna bo'lmoq"],
  [26, 'Telegraph bilan ishlash', 'txrOmxEi8BU', 'article=maqola; publish=nashr qilmoq; title=sarlavha; author=muallif; image=rasm'],
  [27, 'Canva bilan ishlash', 'tCY9a-f0x-A', 'design=dizayn; template=shablon; layout=maket; element=element; export=eksport'],
  [28, 'Matnlar va tez yozish', 'xrNU8xmDPSE', "typing=yozish; speed=tezlik; keyboard shortcut=tez tugmalar; copy=nusxa olish; paste=qo'yish"],
  [29, 'Foydali saytlar', 'p4LH7ktiRfk', 'website=sayt; search engine=qidiruv tizimi; free=bepul; online=onlayn; resource=resurs'],
];

function selectTopicRelevantVocab(
  pool: CourseVocabItem[],
  title: string,
  lessonNum: number,
  priorityTerms: string[]
): CourseVocabItem[] {
  const lower = title.toLowerCase();
  const matched: CourseVocabItem[] = [];
  const seen = new Set<string>();

  for (const hint of priorityTerms) {
    const found = pool.find((v) => v.term.toLowerCase().includes(hint));
    if (found && !seen.has(found.term)) {
      seen.add(found.term);
      matched.push(found);
    }
  }

  for (const item of pool) {
    const words = item.term.toLowerCase().split(/\s+/);
    const uzWords = item.translation.toLowerCase().split(/\s+/);
    if (
      words.some((w) => w.length > 3 && lower.includes(w)) ||
      uzWords.some((w) => w.length > 3 && lower.includes(w))
    ) {
      if (!seen.has(item.term)) {
        seen.add(item.term);
        matched.push(item);
      }
    }
  }

  let cursor = (lessonNum * 3) % pool.length;
  while (matched.length < 7 && seen.size < pool.length) {
    const cand = pool[cursor % pool.length];
    if (!seen.has(cand.term)) {
      seen.add(cand.term);
      matched.push(cand);
    }
    cursor += 1;
  }

  return matched.slice(0, 7);
}

const englishLessons: CourseLesson[] = ENGLISH_RAW.map(
  ([num, title, videoId, vocabRaw]) => {
    const vocab = parseVocabString(vocabRaw);
    const spec = ALL_ENGLISH_SPECS[num];
    return {
      id: String(num),
      courseId: 'ingliz-tili',
      number: num,
      title,
      videoId,
      locked: videoId === null,
      vocab,
      konspekt: buildEnglishKonspekt(num, title, spec, vocab),
      topicQuestions: buildEnglishTopicQuestions(num, title, spec),
    };
  }
);

const capcutLessons: CourseLesson[] = CAPCUT_RAW.map(([num, videoId, rawTitle]) => {
  const title = `${num}-dars. ${rawTitle}`;
  const lower = rawTitle.toLowerCase();
  const hints: string[] = [];
  if (lower.includes('edit') || num <= 2) hints.push('clip', 'timeline', 'trim', 'split');
  if (lower.includes('musiqa') || lower.includes('ovoz') || lower.includes('audio')) {
    hints.push('audio', 'background music', 'voiceover');
  }
  if (lower.includes('yozuv') || lower.includes('matn') || lower.includes('text')) {
    hints.push('text', 'subtitle', 'caption');
  }
  if (lower.includes('keyframe') || lower.includes('harakat')) hints.push('keyframe', 'zoom');
  if (lower.includes('transition') || lower.includes("o'tish")) hints.push('transition', 'speed');
  if (lower.includes('layer') || lower.includes('qatlam') || lower.includes('clone')) {
    hints.push('overlay', 'mask', 'chroma key');
  }
  if (lower.includes('remove') || lower.includes('blur')) hints.push('mask', 'chroma key');
  if (lower.includes('filtr') || lower.includes('adjust') || lower.includes('rang')) {
    hints.push('filter', 'effect', 'resolution');
  }
  if (lower.includes('stiker')) hints.push('sticker', 'effect');
  if (lower.includes('trend') || lower.includes('yasaymiz')) hints.push('template', 'export');

  const vocab = selectTopicRelevantVocab(CAPCUT_VOCAB_POOL, rawTitle, num, hints);
  const spec = getCapcutSpec(num, title);

  return {
    id: String(num),
    courseId: 'capcut',
    number: num,
    title,
    videoId,
    locked: false,
    vocab,
    konspekt: buildPracticalKonspekt(num, title, spec, vocab),
    topicQuestions: buildPracticalTopicQuestions('cc', num, title, spec, vocab),
  };
});

const mobilografiyaLessons: CourseLesson[] = MOBILOGRAFIYA_RAW.map(
  ([num, videoId, rawTitle]) => {
    const title = `${num}-dars. ${rawTitle}`;
    const lower = rawTitle.toLowerCase();
    const hints: string[] = [];
    if (lower.includes('kino') || lower.includes('pro')) {
      hints.push('shot', 'frame', 'composition', 'fps', 'resolution');
    }
    if (lower.includes('rang') || lower.includes('chiroq') || lower.includes('quyosh')) {
      hints.push('light', 'exposure', 'hdr');
    }
    if (lower.includes('ovoz') || lower.includes('mikrofon') || lower.includes('sfx')) {
      hints.push('editing', 'background');
    }
    if (lower.includes('stabilizator')) hints.push('stabilization', 'angle', 'grid');
    if (lower.includes('shtativ')) hints.push('tripod', 'frame', 'vertical', 'landscape');
    if (lower.includes('xotira')) hints.push('resolution', 'fps');

    const vocab = selectTopicRelevantVocab(MOBILOGRAFIYA_VOCAB_POOL, rawTitle, num, hints);
    const spec = getMobilografiyaSpec(num, title);

    return {
      id: String(num),
      courseId: 'mobilografiya',
      number: num,
      title,
      videoId,
      locked: false,
      vocab,
      konspekt: buildPracticalKonspekt(num, title, spec, vocab),
      topicQuestions: buildPracticalTopicQuestions('mob', num, title, spec, vocab),
    };
  }
);

const kompyuterLessons: CourseLesson[] = KOMPYUTER_RAW.map(
  ([num, title, videoId, vocabRaw]) => {
    const vocab = parseVocabString(vocabRaw);
    const spec = KOMPYUTER_SPECS[num];
    return {
      id: String(num),
      courseId: 'kompyuter',
      number: num,
      title,
      videoId,
      locked: false,
      vocab,
      konspekt: buildPracticalKonspekt(num, title, spec, vocab),
      topicQuestions: buildPracticalTopicQuestions('pc', num, title, spec, vocab),
    };
  }
);

export const COURSES: CourseMeta[] = [
  {
    id: 'ingliz-tili',
    title: 'Ingliz tili (0 dan)',
    subtitle: "Alifbodan tortib barcha zamonlar, artikllar va grammatikagacha to'liq kurs",
    lessonCountLabel: '100 dars + Kirish',
    totalLessons: englishLessons.length,
    iconName: 'languages',
    lessons: englishLessons,
  },
  {
    id: 'capcut',
    title: 'CapCut video montaj',
    subtitle: 'Kesish, keyframe, effektlar, matn, ovoz va zamonaviy trend montaj sirlari',
    lessonCountLabel: '39 dars',
    totalLessons: capcutLessons.length,
    iconName: 'scissors',
    lessons: capcutLessons,
  },
  {
    id: 'mobilografiya',
    title: 'Mobilografiya',
    subtitle: "Telefon kamerasi, yorug'lik, ovoz yozish, shtativ va kino kadrlar olish",
    lessonCountLabel: '22 dars',
    totalLessons: mobilografiyaLessons.length,
    iconName: 'smartphone',
    lessons: mobilografiyaLessons,
  },
  {
    id: 'kompyuter',
    title: 'Kompyuter savodxonligi',
    subtitle: 'Windows asoslari, Google Docs/Sheets/Forms/Slides, Telegram va xavfsizlik',
    lessonCountLabel: '29 dars',
    totalLessons: kompyuterLessons.length,
    iconName: 'monitor',
    lessons: kompyuterLessons,
  },
];

export function getCourseById(courseId: string | undefined): CourseMeta | undefined {
  return COURSES.find((c) => c.id === (courseId as CourseId));
}

export function getCourseLesson(
  courseId: string | undefined,
  lessonId: string | undefined
): { course: CourseMeta; lesson: CourseLesson } | undefined {
  const course = getCourseById(courseId);
  if (!course || lessonId === undefined) return undefined;
  const lesson = course.lessons.find((l) => l.id === lessonId);
  if (!lesson) return undefined;
  return { course, lesson };
}
