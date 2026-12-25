import json,time,hmac,hashlib,base64,re,urllib.request as U,urllib.error
from playwright.sync_api import sync_playwright as P
B='http://localhost:8788';ok=[];bad=[]
def T(n,c):(ok if c else bad).append(n)
def q(path,body=None,h={},raw=None):
    d=raw if raw is not None else (json.dumps(body).encode() if body is not None else None);hd={'content-type':'application/json','origin':B,**h}
    class N(U.HTTPRedirectHandler):
        def redirect_request(s,*a):return None
    try:r=U.build_opener(N).open(U.Request(B+path,d,hd));return r.status,r.read().decode(),r.headers
    except urllib.error.HTTPError as e:return e.code,e.read().decode(),e.headers
log=lambda:json.loads(U.urlopen('http://127.0.0.1:9797/log').read())
def hook(ev):
    raw=json.dumps(ev);t=str(int(time.time()));s=hmac.new(b'whsec_local',f'{t}.{raw}'.encode(),hashlib.sha256).hexdigest();return q('/hooks/stripe',raw=raw.encode(),h={'stripe-signature':f't={t},v1={s}'})
T('admin locked',q('/admin')[0]==302 and q('/api/admin/all')[0]==401 and q('/dashboard')[0]==302 and q('/admin.html')[0]==302);T('other origin refused',q('/api/checkout',{},{'origin':'https://evil.example'})[0]==403);T('forged stripe refused',q('/hooks/stripe',raw=b'{}',h={'stripe-signature':'t=1,v1=00'})[0]==400);T('forged jobber refused',q('/hooks/jobber',{},{'x-jobber-hmac-sha256':'AAAA'})[0]==401);T('needs booking',q('/api/checkout',{'svc':['calls'],'biz':'x','owner':'x','phone':'1','mail':'a@b.co','agree':True})[0]==400)
T('import key',q('/api/import',{'leads':[]})[0]==401)
lead=dict(id='frost-line-amarillo',name='Frost Line <b>',kind='Refrigeration',town='Amarillo, TX',look='trades',phone='806-555-0100',contactEmail='info@example.com',headline='Cold',intro='x',services=['A'],reasons=['r'],subject='S',email='Hi [preview link]')
T('import',json.loads(q('/api/import',{'leads':[lead]},{'authorization':'Bearer imp'})[1])['added']==1)
AU={'authorization':'Bearer imp'};bj=lambda b:json.loads(q('/api/import',b,AU)[1]);T('feed key',q('/api/feed')[0]==401)
T('research in',bj({'research':[{'id':'oak-vet-ohio','name':'Oak Vet','town':'Ohio','trade':'Veterinary','needsRead':True,'fit':7},{'id':'../bad','name':'x'}]})['research']==1);T('research filled',bj({'research':[{'id':'oak-vet-ohio','name':'Oak Vet','fit':8,'needsRead':False,'status':'passed'}]})['filled']==1)
T('research kept',bj({'research':[{'id':'oak-vet-ohio','name':'Changed','fit':1,'needsRead':False}]})['filled']==0);T('lead not replaced',bj({'leads':[dict(lead,name='Other')]})['added']==0)
F=json.loads(q('/api/feed',h=AU)[1]);T('feed out',[r['status'] for r in F['research'] if r['id']=='oak-vet-ohio']==['new'] and all('phone' not in x and 'mail' not in x for x in F['leads']+F['clients']+F['checkups']))
p=q('/preview/frost-line-amarillo');T('preview',p[0]==200 and '&#60;b&#62;' in p[1] and '<b>Cold' not in p[1] and 'noindex' in p[2]['x-robots-tag'])
with P() as pw:
    b=pw.chromium.launch();er=[]
    for w,hh in((1280,900),(390,844)):
        for u in('/','/how','/book','/demo','/signup?s=site,google','/login','/checkup','/sample-report','/in','/preview/frost-line-amarillo'):
            g=b.new_page(viewport={'width':w,'height':hh},reduced_motion='reduce');g.on('pageerror',lambda e,u=u:er.append((u,str(e))));g.on('response',lambda r:er.append((r.url,r.status)) if r.status>399 else 0);g.goto(B+u);g.wait_for_timeout(300);sw=g.evaluate('[document.documentElement.scrollWidth,document.body.innerText.length]');T(f'{w} {u} fits',sw[0]<=w and sw[1]>30);g.screenshot(path=f'/tmp/S{w}{re.sub("[^a-z]","",u)[:9]}.png');g.close()
    cx=b.new_context(viewport={'width':1280,'height':900});g=cx.new_page();g.on('pageerror',lambda e:er.append(str(e)))
    g.route('https://js.stripe.com/**',lambda r:r.fulfill(content_type='text/javascript',body='window.Stripe=()=>({createEmbeddedCheckoutPage:async o=>({mount:s=>o.fetchClientSecret().then(x=>document.querySelector(s).textContent="MOUNTED "+x),destroy(){}})})'))
    g.goto(B+'/how');g.click('text=Front Office');g.click('a:text-is("Sign up")');g.wait_for_url('**/signup**');T('sum',"$1,250 today" in g.inner_text('#sum'))
    for k,v in dict(owner='Joe Blow',biz='Joe Blow Plumbing',phone='765-555-0100',mail='joe@example.com',place='Muncie, Indiana',trade='Plumbing',url='joe.example').items():g.fill('#'+k,v)
    g.screenshot(path='/tmp/Ssign.png',full_page=True);g.click('#go');g.wait_for_timeout(300);T('must agree','agree' in g.inner_text('#e'));g.check('#agree');g.click('#go');g.wait_for_timeout(700);T('payment on page','MOUNTED cs_secret' in g.inner_text('#pay') and g.url.startswith(B+'/signup'))
    s=[x for x in log() if 'checkout' in x['u']][-1]['b'];from urllib.parse import parse_qs;f={k:v[0] for k,v in parse_qs(s).items()};T('stripe amounts',f['line_items[0][price_data][unit_amount]']=='99900' and f['line_items[1][price_data][unit_amount]']=='125000' and f['subscription_data[trial_period_days]']=='30' and f['ui_mode']=='embedded_page');sid=f['metadata[signup]']
    g.goto(B+'/welcome?session_id=x');g.wait_for_timeout(300)
    ev={'type':'checkout.session.completed','data':{'object':{'payment_status':'paid','metadata':{'signup':sid},'customer':'cus1','subscription':'sub1'}}};T('hook',hook(ev)[0]==200);hook(ev);g.wait_for_timeout(2500)
    T('questions open','Your business' in g.inner_text('main'));g.fill('#q_legal','Joe Blow LLC');g.screenshot(path='/tmp/Sq.png');n=0
    while g.locator('button:text-is("Save and go on")').count() and n<15:
        if g.locator('#q_area').count():g.fill('#q_area','Muncie and Yorktown')
        if g.locator('[aria-label="Service, row 1"]').count():g.fill('[aria-label="Service, row 1"]','Drain clearing')
        g.click('button:text-is("Save and go on")');g.wait_for_timeout(200);n+=1
    g.click('button:text-is("Finish")');g.wait_for_timeout(300);T('questions done',"everything for now" in g.inner_text('main'))
    T('monthly',hook({'type':'invoice.paid','data':{'object':{'id':'in_1','billing_reason':'subscription_cycle','amount_paid':99900,'parent':{'subscription_details':{'subscription':'sub1'}}}}})[0]==200);hook({'type':'invoice.payment_failed','data':{'object':{'id':'in_2','subscription':'sub1'}}})
    k=b.new_context().new_page();k.on('pageerror',lambda e:er.append(str(e)));k.route('https://js.stripe.com/**',lambda r:r.fulfill(content_type='text/javascript',body='window.Stripe=()=>({createEmbeddedCheckoutPage:async o=>({mount:s=>{document.querySelector(s).textContent="M"},destroy(){}})})'));k.goto(B+'/signup?s=site,google');k.check('#tap');T('tap sum','$549 today for setup and your tap-to-review set' in k.inner_text('#sum'))
    for x,v in dict(owner='Ann Lee',biz='Ann Cafe',phone='1',mail='ann@example.com',place='Reno, Nevada',trade='Cafe').items():k.fill('#'+x,v)
    k.check('#agree');k.click('#go');k.wait_for_timeout(600);T('tap pay text','$549 today' in k.inner_text('#payT'));f2={x:v[0] for x,v in parse_qs([x for x in log() if 'checkout' in x['u']][-1]['b']).items()};T('tap charged',f2['line_items[1][price_data][unit_amount]']=='50000' and f2['line_items[2][price_data][unit_amount]']=='4900');k.goto(B+'/signup?s=site,google,booking,calls,follow');T('tap included',not k.is_visible('#tapL'))
    # checkup
    ck=b.new_context(viewport={'width':390,'height':844}).new_page();ck.on('pageerror',lambda e:er.append(str(e)));ck.route('https://js.stripe.com/**',lambda r:r.fulfill(content_type='text/javascript',body='window.Stripe=()=>({createEmbeddedCheckoutPage:async o=>({mount:s=>o.fetchClientSecret().then(x=>document.querySelector(s).textContent="M "+x),destroy(){}})})'));ck.goto(B+'/checkup')
    for x,v in dict(owner='Rita Vance',biz='Vance Vet',mail='Rita@example.com',place='Reno, Nevada',trade='Vet',pays='Ads, $300').items():ck.fill('#'+x,v)
    ck.select_option('#dom',"I'm not sure");ck.click('#go');ck.wait_for_timeout(600);T('checkup pay on page','M cs_secret' in ck.inner_text('#pay'));f3={x:v[0] for x,v in parse_qs([x for x in log() if 'checkout' in x['u']][-1]['b']).items()};cid=f3['metadata[checkup]'];T('checkup price',f3['line_items[0][price_data][unit_amount]']=='14900' and f3['mode']=='payment');T('unpaid has no report','here' in q('/report/'+cid)[1])
    def su(m):
        q('/api/checkout',{'svc':['google'],'biz':'V','owner':'R','phone':'1','mail':m,'agree':True});return {x:v[0] for x,v in parse_qs([x for x in log() if 'checkout' in x['u']][-1]['b']).items()}
    T('no credit before paying',su('rita@example.com')['line_items[1][price_data][unit_amount]']=='15000')
    ev2={'type':'checkout.session.completed','data':{'object':{'payment_status':'paid','metadata':{'checkup':cid}}}};T('checkup hook',hook(ev2)[0]==200);hook(ev2);time.sleep(.4);T('checkup mail',sum('Your marketing checkup' in y['b'] for y in log())==1)
    z=su('rita@example.com');T('credit comes off',z['line_items[1][price_data][unit_amount]']=='100' and 'less your $149' in z['line_items[1][price_data][product_data][name]']);T('others pay full',su('zed@example.com')['line_items[1][price_data][unit_amount]']=='15000')
    hook({'type':'checkout.session.completed','data':{'object':{'payment_status':'paid','metadata':{'signup':z['metadata[signup]']},'customer':'c9','subscription':'s9'}}});T('credit used once',su('rita@example.com')['line_items[1][price_data][unit_amount]']=='15000')
    # booking
    g.goto(B+'/book');
    for _ in range(3):
        d=g.locator('button[aria-label$=", open"]')
        if d.count():break
        g.click('[aria-label="Next month"]')
    d.first.click();g.wait_for_timeout(100);g.locator('button:text-matches("^[0-9]+:00")').first.click()
    for k,v in(('name','Marie Lopez'),('phone','575-555-0111'),('mail','marie@example.com'),('about','Salon site')):g.fill('#b_'+k,v)
    g.screenshot(path='/tmp/Sbook.png');g.click('text=Book this time');g.wait_for_timeout(500);g.screenshot(path='/tmp/Sbooked.png');tk=json.loads(q('/api/slots')[1])['taken'];T('booked',len(tk)==1);T('double booking refused',q('/api/book',{'slot':tk[0],'name':'x','phone':'1','mail':'a@b.co'})[0]==409);T('shift day refused',q('/api/book',{'slot':1830000000000//3600000*3600000,'name':'x','phone':'1','mail':'a@b.co'})[0] in(400,409))
    # sign in
    def signin(m):
        T('login '+m,q('/api/login',{'mail':m})[0]==200);time.sleep(.5);x=[y for y in log() if 'emails' in y['u'] and '/in?t=' in y['b'] and m in y['b']][-1];return re.search(r'/in\?t=[\w-]+',x['b'])[0]
    q('/api/login',{'mail':'nobody@example.com'});T('unknown gets no mail',not any('nobody' in y['b'] for y in log()))
    l=signin('owner@example.com');g.goto(B+l);g.click('#g');g.wait_for_url('**/admin');g.wait_for_timeout(900);t=g.inner_text('main');T('portal alert','Joe Blow Plumbing, Indiana' in t and '$1,250 setup, then $999' in t);T('portal people','Marie Lopez' in t and 'did not go through' in t and 'Finished their setup' in t);g.screenshot(path='/tmp/Sadmin.png',full_page=True)
    T('link works once',q('/api/in',{'t':l.split('=')[1]})[0]==401)
    g.locator('section',has_text='Joe Blow Plumbing').locator('text=Open profile').first.click();t=g.inner_text('main');T('facts','Drain clearing' in t and 'Muncie and Yorktown' in t);g.click('nav >> text=Money');t=g.inner_text('main');T('money','$2,399' in t);g.click('nav >> text=Clients');g.click('text=Vance Vet >> nth=-1');g.wait_for_timeout(200);T('checkup in portal',"I'm not sure" in g.inner_text('main'));g.fill('#kj','Here: '+json.dumps(dict(sum='Good shop.',first=['Fix hours'],areas={k:dict(grade='ok',found='Found '+k,fix='Fix') for k in('phone','google','reviews','calls')},bills=['Ads | $300 | <b>Keep</b>'])));g.click('text=Fill in the report');g.wait_for_timeout(1200);g.evaluate('window.open=u=>{window.OPENED=u;return {}}');g.click('text=Send the report');g.click('text=Send it');g.wait_for_timeout(600);rp=q('/report/'+cid);T('report sent',rp[0]==200 and 'Found google' in rp[1] and '&#60;b&#62;' in rp[1] and 'report%2F'+cid in g.evaluate('window.OPENED'));g.click('nav >> text=Settings');g.screenshot(path='/tmp/Sset.png',full_page=True);T('status','test mode' in g.inner_text('main'));g.click('nav >> text=Outreach');T('lead in portal','Frost Line' in g.inner_text('main'));g.click('button:text-is("Skip")');g.wait_for_timeout(300);T('skipped preview gone','no longer' in q('/preview/frost-line-amarillo')[1])
    c2=b.new_context();h=c2.new_page();h.on('pageerror',lambda e:er.append(str(e)));l=signin('joe@example.com');h.goto(B+l);h.click('#g');h.wait_for_url('**/dashboard');h.wait_for_timeout(500);t=h.inner_text('body');h.fill('#ask','New hours please');h.click('button:text-is("Send")');h.wait_for_timeout(300);T('ask','Got it' in h.inner_text('main'));T('no sample data','Wallace' not in t);T('client name','Joe Blow Plumbing' in t and 'Halvorsen' not in t);h.screenshot(path='/tmp/Sclient.png',full_page=True);T('client cannot open portal',h.goto(B+'/admin').url.endswith('/login') and h.evaluate("fetch('/api/admin/all').then(r=>r.status)")==401)

    r=h.goto(B+'/jobber/connect');h.wait_for_timeout(500);T('jobber connected','Jobber is connected' in h.content());raw=json.dumps({'data':{'webHookEvent':{'topic':'APP_DISCONNECT','accountId':'ACC1','itemId':'i','occurredAt':'t'}}});T('jobber hook',q('/hooks/jobber',raw=raw.encode(),h={'x-jobber-hmac-sha256':base64.b64encode(hmac.new(b'jsecret',raw.encode(),hashlib.sha256).digest()).decode()})[0]==200);time.sleep(.6)
    post=lambda d:cx.request.post(B+'/api/admin/doc',data=json.dumps({'op':'up','path':'clients/'+sid,'data':d}),headers={'content-type':'application/json','origin':B}).status
    T('tag saved',post({'tag':'001, 002','review':'https://g.page/r/abc/review'})==200);z=q('/r/002');T('tap opens reviews',z[0]==302 and z[2]['location']=='https://g.page/r/abc/review');T('unknown tag',q('/r/009')[0]==200);post({'review':'https://evil.example/x'});T('only google links','location' not in q('/r/001')[2])
    a=json.loads(cx.request.get(B+'/api/admin/all').text());T('tap on client',any(x['tap'] for x in a['clients']));c=next(x for x in a['clients'] if x['biz']=='Joe Blow Plumbing');T('jobber disconnect noted',any(x['k']=='Jobber' and x['v']=='Disconnected' for x in c['access']));T('ask in portal',any('New hours' in x['why'] for x in a['people']));T('two clients, four payments',len(a['clients'])==2 and len(a['payments'])==4 and 'stripe' not in c)
    m=[json.loads(y['b']) for y in log() if y['u']=='/emails'];print([(x['to'][0],x['subject']) for x in m]);print('page errors',er)
print(len(ok),'ok');print('BAD',bad)
