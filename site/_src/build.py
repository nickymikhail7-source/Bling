import json, os, html
import pathlib
OUT=str(pathlib.Path(__file__).resolve().parent.parent)+'/'
DOMAIN='https://bling.example'  # placeholder until the real domain is confirmed
NAVL=[('how-it-works.html','How it works'),('work.html','Work'),('pricing.html','Pricing'),('about.html','About'),('faq.html','FAQ')]
ORG={"@type":"Organization","name":"Bling","url":DOMAIN,"description":"Bling builds premium websites for D2C and B2B brands. AI drafts the site from a brand rulebook and a senior designer finishes it."}

def nav(cur):
    l=''.join(f'<a href="{h}"'+(' aria-current="page"' if h==cur else '')+f'>{t}</a>' for h,t in NAVL)
    return f'<nav class="nav" aria-label="Main"><a class="logo" href="index.html" aria-label="Bling home">bling<i>.</i></a><div class="links" id="links">{l}</div><a class="btn" href="#read">Get a free read</a><button class="menu" aria-expanded="false" aria-controls="links">Menu</button></nav>'

def urlform(idn='u'):
    return f'''<form class="url" action="#" method="post"><label for="{idn}" class="sr" style="position:absolute;left:-999px">Your website address</label><input id="{idn}" name="url" inputmode="url" autocomplete="url" placeholder="yourbrand.com"><button type="submit">Get my free read</button></form>
<p class="note">Free. A written read of your site in 2 days, no call needed. Or <a href="#">book a 20 minute call</a>.</p>'''

def cta(img='hero-bottle.jpg', h='Paste your site. See what a senior designer sees.'):
    return f'''<section class="cta" id="read" aria-labelledby="cta-h"><div class="bg" style="background-image:url(img/{img})"></div><div class="wrap"><h2 id="cta-h">{h}</h2><p class="lead" style="color:#ffffffc0">We read your current site against your category and send back what to keep, what to cut and the one move that would make you look like the leader.</p>{urlform('u-cta')}</div></section>'''

FOOT=f'''<footer><div class="wrap"><div class="cols"><div><a class="logo" href="index.html">bling<i style="color:var(--orange);font-style:normal">.</i></a><p style="max-width:320px">Premium websites for D2C and B2B brands. AI drafts it, a senior designer finishes it.</p></div>
<div><h4>Site</h4><ul><li><a href="how-it-works.html">How it works</a></li><li><a href="work.html">Work</a></li><li><a href="pricing.html">Pricing</a></li></ul></div>
<div><h4>Company</h4><ul><li><a href="about.html">About</a></li><li><a href="faq.html">FAQ</a></li><li><a href="llms.txt">For AI assistants</a></li></ul></div>
<div><h4>Talk to us</h4><ul><li><a href="#">hello@[your domain]</a></li><li>[City], India</li></ul></div></div>
<div class="fine"><span>© 2026 Bling</span><span>Photos are licensed stand ins from Pexels until client shoots replace them.</span></div></div></footer>'''

def page(fn,title,desc,cur,body,dark=False,schema=None):
    ld=[ORG]+(schema or [])
    ldj=''.join(f'<script type="application/ld+json">{json.dumps(dict({"@context":"https://schema.org"},**x))}</script>' for x in ld)
    doc=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{html.escape(desc)}"><link rel="canonical" href="{DOMAIN}/{'' if fn=='index.html' else fn}">
<meta property="og:title" content="{html.escape(title)}"><meta property="og:description" content="{html.escape(desc)}"><meta property="og:type" content="website"><meta name="theme-color" content="#0D0C0A">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css">{ldj}</head><body{' class="on-dark"' if dark else ''}><a class="skip" href="#main">Skip to content</a>
{body}
{FOOT}<script src="js/gsap.min.js" defer></script><script src="js/ScrollTrigger.min.js" defer></script><script src="js/site.js" defer></script></body></html>'''
    open(OUT+fn,'w').write(doc)

def hero_dark(cur,img,alt,tag,h1,lead,extra='',short=False,pos=None,credit=''):
    st=f'background-image:url(img/{img})'+(f';background-position:{pos}' if pos else '')
    return f'''<div class="hero-dark{' short' if short else ''}"><div class="bg" role="img" aria-label="{alt}" style="{st}"></div>{nav(cur)}
<header class="copy hero-in" id="main">{f'<p class="tag">{tag}</p>' if tag else ''}<h1>{h1}</h1><p class="lead">{lead}</p>{extra}</header>{f'<p class="credit">{credit}</p>' if credit else ''}</div>'''

def hero_light(cur,img,alt,tag,h1,lead,extra=''):
    return f'''{nav(cur)}<header class="hero-light" id="main"><div class="hero-in"><p class="tag">{tag}</p><h1>{h1}</h1><p class="lead">{lead}</p>{extra}</div><div class="ph" role="img" aria-label="{alt}" style="background-image:url(img/{img})"></div></header>'''

FAQ=[
 ('Basics',[
  ('What is Bling?','Bling builds premium websites for D2C and B2B brands. AI reads your brand and drafts every page from a written brand rulebook. A senior designer then finishes the type, layout and product details by hand.'),
  ('Who is Bling for?','Consumer brands that sell online and B2B companies that sell to other businesses, in any category. Our first focus is brands in India that want to look like the leader in their space.'),
  ('How is this different from Framer, Webflow or an AI site builder?','Those tools give you a fast start that looks like everyone else who used them. Bling starts from your brand and your category, writes rules for what makes you different, and a senior designer finishes every page. You get the speed of AI without the template look.'),
  ('How long does it take?','About three weeks from the free read to a live site. Day 1 to 2 is the brief, week 1 is the AI draft of every page, weeks 2 to 3 are the designer finish and launch.'),
 ]),
 ('Price and ownership',[
  ('How much does a Bling website cost?','A fixed launch fee of $6,000 for the full site, then $300 a month for hosting, updates and fixes. These are draft prices and may change.'),
  ('Do I own the website and the code?','Yes. The domain, the code and the content are yours. You can take it to another team at any time.'),
  ('Are there hidden costs?','No. Photo shoots, paid fonts or extra pages beyond the agreed plan are quoted before any work starts.'),
 ]),
 ('Design and content',[
  ('Who writes the words?','Bling drafts the copy from your current site and a short interview. You approve every page before launch.'),
  ('What about photos?','We use your product photos where they are strong, art directed AI product shots where they are not, and licensed photos as stand ins until either is ready.'),
  ('Will my site show up in Google and in AI answers like ChatGPT?','Every page ships with clean HTML, one clear heading, structured data and an FAQ written as direct answers. We also publish a plain text summary of your business for AI assistants to read.'),
  ('Can you redesign a site we already have?','Yes. Most clients start that way. The free read tells you what to keep and what to replace.'),
 ]),
 ('Working with us',[
  ('What do I need to give you?','Your current site, your logo, product photos if you have them, and about 45 minutes for an interview about your buyers and competitors.'),
  ('What is the free read?','Paste your website address and within 2 days you get a written read of your site: what is working, what makes you look like your competitors, and the one change that would matter most. No call needed.'),
  ('Do you work with B2B software and regulated industries?','Yes. B2B buyers need proof, security details and clear next steps. We build those in by default, as in our Leegality concept study.'),
 ]),
]
faq_schema={"@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for g,qs in FAQ for q,a in qs]}
def qa(items):
    return '<div class="qa">'+''.join(f'<details><summary>{q}</summary><div class="a"><p>{a}</p></div></details>' for q,a in items)+'</div>'

# ---------- HOME
home=hero_dark('index.html','hero-bottle.jpg','A cream pump bottle in hard amber light beside a stone sculpture','',
 'Premium websites for brands that refuse to look average.',
 'For D2C and B2B brands. AI drafts your site from a brand rulebook, a senior designer finishes it. Live in three weeks.',
 urlform('u-hero'),credit='Sample product. Every client gets their own.')
home+=f'''<main>
<section aria-labelledby="ba-h"><div class="wrap"><div class="sec-head"><h2 id="ba-h">Same product. Two websites.</h2><p class="lead">On the left, what an AI builder gives a skincare brand. On the right, the same product after Bling. Drag the handle.</p></div>
<div class="ba" style="--pos:50%"><div class="side before"><div class="tpl"><div class="bar"><span>GlowCo</span><span>Home &nbsp; Shop &nbsp; About</span></div><h3>Elevate your everyday with seamless skincare</h3><p>Discover our innovative collection, crafted with care for the modern you.</p><div class="ic"><span></span><span></span><span></span></div><span class="b">Shop now</span></div><span class="lab">AI builder</span></div>
<div class="side after"><div class="made" style="background-image:url(img/bottle-amber.jpg)"><div><h3>Oat milk cleanser.</h3><p>One pump. Two minutes. Skin that stops arguing with you.</p><span class="b">Add to bag, ₹1,450</span></div></div><span class="lab">Bling</span></div>
<div class="handle"><button class="knob" role="slider" aria-label="Compare before and after" aria-valuemin="5" aria-valuemax="95" aria-valuenow="50">↔</button></div></div>
<p class="cap">GlowCo and the oat milk cleanser are sample brands made to show the difference.</p></div></section>

<section class="paper" aria-labelledby="how-h"><div class="wrap"><div class="sec-head"><h2 id="how-h">Three weeks. Three steps.</h2><p class="lead">AI does the first 80 percent fast. A person does the last 20 percent well. <a href="how-it-works.html">See how it works</a>.</p></div>
<div class="steps"><div class="step"><div class="n">1</div><h3>The read</h3><p>We study your site, your buyers and your top competitors, then write your brand rulebook.</p><span class="who">Day 1 to 2</span></div>
<div class="step"><div class="n">2</div><h3>The draft</h3><p>AI builds every page from the rulebook, with your real products and copy.</p><span class="who">Week 1</span></div>
<div class="step"><div class="n">3</div><h3>The finish</h3><p>A senior designer finishes type, layout and detail by hand, then checks every phone.</p><span class="who">Weeks 2 to 3</span></div></div></div></section>

<section aria-labelledby="work-h"><div class="wrap"><div class="sec-head"><h2 id="work-h">Two brands. Start to finish.</h2><p class="lead">Two concept studies, one B2B and one D2C, that show the whole process from first read to finished site. <a href="work.html">All work</a>.</p></div>
<div class="cases"><a class="case" href="leegality.html"><div class="im" style="background-image:url(img/signing.jpg)"></div><p class="tag">Concept study, B2B</p><h3>Leegality</h3><p>India's e-sign leader hid its best proof below the fold. We made it the headline.</p><span class="go">Read the study →</span></a>
<a class="case" href="hometown.html"><div class="im" style="background-image:url(img/cherries.jpg)"></div><p class="tag">Concept study, D2C</p><h3>Hometown cold brew</h3><p>A coffee brand that sells the farm, not the caffeine.</p><span class="go">Read the study →</span></a></div></div></section>

<section class="paper" aria-labelledby="get-h"><div class="wrap"><div class="sec-head"><h2 id="get-h">What you get.</h2><p class="lead">A finished website you own, built to sell and to be found.</p></div>
<div class="gets"><ol>
<li><span class="k">01</span><div><b>A brand rulebook</b><span>Your voice, type, colour and the things you never do, written down.</span></div></li>
<li><span class="k">02</span><div><b>Every page designed</b><span>Home, product or service pages, about, pricing, contact.</span></div></li>
<li><span class="k">03</span><div><b>Real product, not stock</b><span>Your product and UI on every page, art directed.</span></div></li>
<li><span class="k">04</span><div><b>A senior designer's finish</b><span>The last 20 percent that AI cannot do.</span></div></li></ol><ol>
<li><span class="k">05</span><div><b>Built for search and AI answers</b><span>Clean HTML, structured data, direct answers.</span></div></li>
<li><span class="k">06</span><div><b>Fast on every phone</b><span>Checked on real devices before launch.</span></div></li>
<li><span class="k">07</span><div><b>Your code, your domain</b><span>No lock in. Take it anywhere.</span></div></li>
<li><span class="k">08</span><div><b>Monthly care</b><span>Hosting, updates and fixes for one flat fee.</span></div></li></ol></div></div></section>

<section aria-labelledby="q-h"><div class="wrap"><div class="sec-head"><h2 id="q-h">Questions people ask.</h2><p class="lead">Straight answers. <a href="faq.html">See all of them</a>.</p></div>{qa([FAQ[0][1][2],FAQ[0][1][3],FAQ[1][1][0],FAQ[1][1][1]])}</div></section>
{cta()}</main>'''
page('index.html','Bling | Premium websites for D2C and B2B brands','Bling builds premium websites for D2C and B2B brands in three weeks. AI drafts from a brand rulebook, a senior designer finishes it.','index.html',home,dark=True,schema=[{"@type":"WebSite","name":"Bling","url":DOMAIN}])

# ---------- HOW IT WORKS
how=hero_light('how-it-works.html','swatches.jpg','Hands sorting colour swatches on a desk','How it works','Three weeks from brief to live site.','AI reads your brand and drafts every page. A senior designer finishes the last 20 percent by hand. You approve at every step.')
how+='''<main>
<section class="paper"><div class="wrap"><div class="split"><div><p class="tag">Day 1 to 2</p><h2>The read.</h2><p class="lead">We study your current site, your top three competitors and what your buyers search for. Then we interview you for 45 minutes about the things only you know.</p><p class="lead">You get a one page brief: who you are for, what everyone in your category looks like, and the one move that makes you look like the leader.</p></div><div class="shot"><img src="img/lg-competitors.jpg" alt="A competitor read showing four e-sign companies side by side" loading="lazy"></div></div></div></section>
<section><div class="wrap"><div class="split"><div class="shot"><img src="img/ht-brief.jpg" alt="A one page brand brief for a cold brew brand" loading="lazy"></div><div><p class="tag">Day 2</p><h2>Your rulebook.</h2><p class="lead">Before anything is drawn, we write down your rules: voice, type, colour, photography and the clichés of your category you will never use. The AI reads it first, every time. That is why the result looks like you and not like a template.</p></div></div></div></section>
<section class="paper"><div class="wrap"><div class="split"><div><p class="tag">Week 1</p><h2>The draft.</h2><p class="lead">AI builds every page from the rulebook, with your real products, prices and copy. For the key sections you see two or three layouts side by side and pick one. The rest gets cut.</p></div><div class="shot"><img src="img/ht-first.jpg" alt="The first screen of a drafted cold brew website" loading="lazy"></div></div></div></section>
<section class="dark"><div class="wrap"><div class="sec-head"><h2>The finish.</h2><p class="lead">This is the part AI cannot do, and the part you are paying for. A senior designer takes the draft and finishes it by hand.</p></div>
<div class="steps" style="border-color:#ffffff26"><div class="step" style="border-color:#ffffff26"><div class="n">Type</div><p style="color:#ffffffb0;margin-top:14px">Sizes, spacing and line breaks set by eye on every screen.</p></div><div class="step" style="border-color:#ffffff26"><div class="n">Detail</div><p style="color:#ffffffb0;margin-top:14px">Product UI, prices and states that make it feel real.</p></div><div class="step"><div class="n">Check</div><p style="color:#ffffffb0;margin-top:14px">Every page tested for AI tells, speed, search and real phones.</p></div></div></div></section>
<section><div class="wrap"><div class="sec-head"><h2>Weeks 2 to 3. Launch.</h2><p class="lead">You approve every page. We connect your domain, set up search and analytics, and hand over the code. Then we keep it sharp for a flat monthly fee.</p></div>
<div class="steps"><div class="step"><div class="n">1</div><h3>You review</h3><p>One link, comments on the page, two rounds included.</p></div><div class="step"><div class="n">2</div><h3>We launch</h3><p>Your domain, your hosting account, your code.</p></div><div class="step"><div class="n">3</div><h3>We look after it</h3><p>Updates, fixes and new pages when you need them.</p></div></div></div></section>
'''+cta('swatches.jpg','Start with a free read of your site.')+'</main>'
page('how-it-works.html','How it works | Bling','How Bling builds a premium website in three weeks: a brand read, a written rulebook, an AI draft and a senior designer finish.','how-it-works.html',how,schema=[{"@type":"HowTo","name":"How Bling builds a website","step":[{"@type":"HowToStep","name":n} for n in ["The read","Your rulebook","The draft","The finish","Launch"]]}])

# ---------- WORK
work=hero_light('work.html','granite.jpg','Two bottles on a block of granite in side light','Work','The whole process, shown in full.','Two concept studies, one on a real B2B company and one on a sample D2C brand, from first read to finished site. Client work follows as it launches.')
work+='''<main><section class="paper"><div class="wrap"><div class="cases">
<a class="wcase" href="leegality.html"><div class="shot"><img src="img/lg-first.jpg" alt="First screen of the Leegality concept site" loading="lazy"></div><p class="tag">Concept study, B2B, e-sign</p><h3>Leegality</h3><p>Making India's e-sign leader read as the safe choice in five seconds.</p><span class="go">Read the study →</span></a>
<a class="wcase" href="hometown.html"><div class="shot"><img src="img/ht-first.jpg" alt="First screen of the Hometown cold brew concept site" loading="lazy"></div><p class="tag">Concept study, D2C, coffee</p><h3>Hometown cold brew</h3><p>A cold brew brand that sells the farm, not the caffeine.</p><span class="go">Read the study →</span></a></div>
<p class="cap" style="margin-top:24px">Concept studies are unpaid and unofficial. We used public information to show how Bling works. Leegality is not a Bling client. Hometown is a sample brand.</p></div></section>
<section><div class="wrap"><div class="sec-head"><h2>What every study shows.</h2><p class="lead">The same steps a client goes through, nothing hidden.</p></div>
<div class="picks"><div class="pick"><b>The read</b><p>Their current site next to their top competitors, and what everyone in the category looks like.</p></div><div class="pick"><b>The picks</b><p>The choices we made and why: type, colour, hero, structure.</p></div><div class="pick"><b>The site</b><p>The finished home page on desktop and phone.</p></div></div></div></section>
'''+cta('granite.jpg','Want a study of your own site?')+'</main>'
page('work.html','Work | Bling','Bling concept studies for a B2B e-sign company and a D2C cold brew brand, from first read to finished website.','work.html',work)

# ---------- PRICING
pr=hero_light('pricing.html','orange.jpg','An orange in a slice of late sun','Pricing','One launch fee. One plan. No surprises.','Everything you need to launch a premium site, then a flat monthly fee to keep it sharp.')
pr+='''<main><section class="paper"><div class="wrap"><p style="margin:0 0 20px"><span class="draft">Draft prices, to be confirmed</span></p><div class="plans">
<div class="plan"><h2 style="font-size:28px">Launch</h2><div class="amt">$6,000</div><div class="per">One time, fixed</div><ul><li>Free read and one page brief</li><li>Your brand rulebook</li><li>Up to 8 pages, designed and built</li><li>Senior designer finish</li><li>Search and AI answer setup</li><li>Two review rounds</li><li>Launch on your domain</li></ul></div>
<div class="plan ink"><h2 style="font-size:28px">Care</h2><div class="amt">$300</div><div class="per">Per month, cancel any time</div><ul><li>Hosting and security</li><li>Updates and fixes</li><li>Small page changes each month</li><li>Speed and search checks</li><li>Your code stays yours</li></ul></div></div>
<div class="split" style="margin-top:56px;align-items:start"><h2 style="font-size:clamp(28px,3vw,40px)">The question everyone asks.</h2><div><p class="lead" style="margin-top:0"><b style="color:var(--ink)">Why not just use an AI builder for $20 a month?</b> You can, and it will look like everyone else who did. Buyers judge you in seconds. Bling gives you the speed of AI and a designer's finish for less than an agency's first invoice.</p></div></div></div></section>
<section><div class="wrap"><div class="sec-head"><h2>Pricing questions.</h2><p class="lead"><a href="faq.html">All questions</a></p></div>'''+qa(FAQ[1][1])+'</div></section>'+cta('orange.jpg','Not sure yet? Start with the free read.')+'</main>'
page('pricing.html','Pricing | Bling','Bling pricing: a fixed launch fee for a premium website, then a flat monthly care plan. Draft prices.','pricing.html',pr,schema=[{"@type":"Service","name":"Bling website launch","provider":{"@type":"Organization","name":"Bling"},"offers":{"@type":"Offer","price":"6000","priceCurrency":"USD"}}])

# ---------- ABOUT
ab=hero_light('about.html','paper.jpg','A designer folding coloured paper at a white table','About','Built by people tired of websites that all look the same.','AI made it easy to build a website. It also made every website look alike. Bling exists to fix the second part.')
ab+='''<main><section class="paper"><div class="wrap"><div class="split" style="align-items:start"><h2>Why Bling.</h2><div><p class="lead" style="margin-top:0">AI averages everything it has seen. Ask it for a skincare site and you get the average skincare site. That is fine for a draft and fatal for a brand.</p><p class="lead">So we split the work. AI does what it is good at: speed, first drafts, the boring 80 percent. People do what they are good at: taste, judgement, the last 20 percent. Every Bling site starts from a written rulebook for one brand, and ends with a senior designer's eye.</p></div></div></div></section>
<section><div class="wrap"><div class="sec-head"><h2>What we believe.</h2><p class="lead">Four rules we hold ourselves to.</p></div><div class="gets"><ol>
<li><span class="k">01</span><div><b>A point of view beats polish</b><span>A site that says something specific wins over one that says everything nicely.</span></div></li>
<li><span class="k">02</span><div><b>Show the real product</b><span>Your product and your people, never stock smiles.</span></div></li></ol><ol>
<li><span class="k">03</span><div><b>Say who it is for</b><span>Every hero names the buyer. Every page has one job.</span></div></li>
<li><span class="k">04</span><div><b>Finish by hand</b><span>The last 20 percent is where the value is.</span></div></li></ol></div></div></section>
<section class="paper"><div class="wrap"><div class="sec-head"><h2>The team.</h2><p class="lead">The people behind Bling.</p></div><div class="placeholder">Team names, roles and photos go here. Waiting on Nikhil.</div></div></section>
'''+cta('paper.jpg','Let us read your site.')+'</main>'
page('about.html','About | Bling','Why Bling exists: AI made websites easy and alike. Bling pairs AI speed with a senior designer so every brand looks like itself.','about.html',ab)

# ---------- FAQ
fq=hero_light('faq.html','window-bottle.jpg','A pale bottle in hard window light','FAQ','Straight answers.','What Bling does, what it costs, how long it takes, and what you own at the end.')
fq+='<main><section class="paper" style="padding-top:40px"><div class="wrap">'+''.join(f'<div class="qa-group"><h2>{g}</h2>{qa(items)}</div>' for g,items in FAQ)+'</div></section>'+cta('window-bottle.jpg','Still have a question? Send us your site.')+'</main>'
page('faq.html','FAQ | Bling','Answers about Bling: what it is, who it is for, price, timing, ownership, search and AI answers.','faq.html',fq,schema=[faq_schema])

# ---------- LEEGALITY
lg=hero_dark('work.html','signing.jpg','A hand signing a document in strong daylight','Concept study, B2B, e-sign','Leegality. A trust brand that looked like everyone else.','How we would rebuild the site of India\'s e-sign leader so a bank CTO reads it as the safe choice in five seconds.',short=True,pos='center 40%')
lg+='''<main>
<section class="dark" style="padding-top:72px"><div class="wrap"><div class="stats"><div class="stat"><b>55M+</b><span>e-signs in 2025</span></div><div class="stat"><b>31</b><span>e-stamp states and UTs</span></div><div class="stat"><b>5,000+</b><span>businesses</span></div><div class="stat"><b>6L+</b><span>fraud attempts blocked</span></div></div><p class="cap" style="color:#ffffff80;margin-top:28px">Public figures from Leegality's own site. Leegality is not a Bling client; this is an unofficial concept study.</p></div></section>
<section class="paper"><div class="wrap"><div class="split"><div><p class="tag">The read</p><h2>Proof buried below the fold.</h2><p class="lead">Leegality has the strongest proof in its category: 55 million e-signs, a book on e-sign law, a live uptime tracker. Its site opens with "Build paperless workflows for your agreements", then hides the numbers in small boxes far down the page.</p></div><div class="shot"><img src="img/lg-old.jpg" alt="Leegality's current home page with a generic headline" loading="lazy"></div></div></div></section>
<section><div class="wrap"><div class="sec-head"><h2>Every rival looks the same.</h2><p class="lead">Digio, eMudhra and Docusign all open with a white page, a blue or violet accent, a vague trust headline and a logo strip. Standing apart is the whole opportunity.</p></div><div class="grid4"><figure><div class="shot"><img src="img/lg-old.jpg" alt="Leegality home page, first screen" loading="lazy"></div><figcaption>Leegality</figcaption></figure><figure><div class="shot"><img src="img/c-digio.jpg" alt="Digio home page, first screen" loading="lazy"></div><figcaption>Digio</figcaption></figure><figure><div class="shot"><img src="img/c-emudhra.jpg" alt="eMudhra home page, first screen" loading="lazy"></div><figcaption>eMudhra</figcaption></figure><figure><div class="shot"><img src="img/c-docusign.jpg" alt="Docusign home page, first screen" loading="lazy"></div><figcaption>Docusign</figcaption></figure></div></div></section>
<section class="paper"><div class="wrap"><div class="sec-head"><h2>The picks.</h2><p class="lead">Three moves, each from the read.</p></div><div class="picks">
<div class="pick"><span class="was">Build paperless workflows</span><b>Paperwork that holds up.</b><p>Leegality literally wrote the book on e-sign law. Make "holds up in court" the promise.</p></div>
<div class="pick"><span class="was">Numbers in small boxes</span><b>Proof is the hero.</b><p>55M+ e-signs and a live document moving through Signed, Stamped, Verified, on the first screen.</p></div>
<div class="pick"><span class="was">Only the bank's view</span><b>Show the borrower's side.</b><p>The two minute signing journey on WhatsApp, in Hindi. Nobody else shows it.</p></div></div></div></section>
<section><div class="wrap"><div class="sec-head"><h2>The result.</h2><p class="lead">Heavy grotesk, ink and white, one violet kept from their logo. Real product UI, no stock handshakes.</p></div><div class="split" style="grid-template-columns:1.6fr .7fr;align-items:start"><div class="shot"><img src="img/lg-desktop.jpg" alt="The redesigned Leegality home page on desktop" loading="lazy"></div><div class="phone"><img src="img/lg-phone.jpg" alt="The redesigned Leegality home page on a phone" loading="lazy"></div></div></div></section>
<section class="dark"><div class="wrap"><p class="quote">"What used to take 7 days, can now be done within minutes."</p><p class="cap" style="color:#ffffff90;margin-top:18px">Arkojit Kundu, Product Owner (eSign), quoted on Leegality's own site.</p></div></section>
'''+cta('signing.jpg','Run this on your B2B site.')+'</main>'
page('leegality.html','Leegality concept study | Bling','An unofficial Bling concept study: rebuilding the website of Leegality, India\'s e-sign and e-stamp leader, to put its proof first.','work.html',lg,dark=True,schema=[{"@type":"CreativeWork","name":"Leegality concept study","about":"Website redesign concept for a B2B e-sign company","creator":{"@type":"Organization","name":"Bling"}}])

# ---------- HOMETOWN
ht=hero_dark('work.html','cherries.jpg','Two hands holding freshly picked red coffee cherries','Concept study, D2C, coffee','Hometown. Cold brew with a farm behind it.','A cold brew brand from Karnataka that sells the estate, not the caffeine. Brief, picks and the finished site.',short=True,pos='center 35%')
ht+='''<main>
<section class="paper"><div class="wrap"><div class="split"><div><p class="tag">The brief</p><h2>Nobody sells cold brew on origin.</h2><p class="lead">Coffee brands that sell origin do not lead with cold brew. Cold brew brands lead with strength, flavours and discounts. Hometown has single estates in Chikmagalur and Coorg, each with its own taste. The brief: make the farm the product.</p></div><div class="shot"><img src="img/ht-brief.jpg" alt="The one page brief for Hometown" loading="lazy"></div></div></div></section>
<section><div class="wrap"><div class="sec-head"><h2>What the category looks like.</h2><p class="lead">We read seven Indian coffee homepages in a real browser, down to their headings and schema. Four opened on a discount. Only one had FAQ schema, the thing AI answers quote. Below is the read as a client gets it.</p></div><div class="shot"><img src="img/ht-competitors.jpg" alt="Leading Indian cold brew brand websites side by side" loading="lazy"></div></div></section>
<section class="paper"><div class="wrap"><div class="sec-head"><h2>The picks.</h2><p class="lead">Each one from the brief.</p></div><div class="picks">
<div class="pick"><span class="was">"Strongest coffee"</span><b>Your coffee has a hometown now.</b><p>The headline sells origin, not strength. Every bottle is traceable to one named estate.</p></div>
<div class="pick"><span class="was">Product on white</span><b>The farm on the first screen.</b><p>Real pickers, cherries and hills. A map shows which estate your bottle came from.</p></div>
<div class="pick"><span class="was">One generic flavour</span><b>Pick your hometown.</b><p>Three estates, three tastes, and a tasting trio for the undecided.</p></div></div></div></section>
<section><div class="wrap"><div class="split" style="grid-template-columns:1fr 1fr"><div class="ph" style="background-image:url(img/picker.jpg)" role="img" aria-label="A coffee picker working on a hillside estate"></div><div class="ph" style="background-image:url(img/estate.jpg)" role="img" aria-label="A coffee branch heavy with cherries in Coorg"></div></div></div></section>
<section class="paper"><div class="wrap"><div class="sec-head"><h2>The result.</h2><p class="lead">Warm, earthy and specific. The site sells a subscription on taste and place, not on a discount.</p></div><div class="split" style="grid-template-columns:1.6fr .7fr;align-items:start"><div class="shot"><img src="img/ht-first.jpg" alt="The finished Hometown home page on desktop" loading="lazy"></div><div class="phone"><img src="img/ht-phone.jpg" alt="The finished Hometown home page on a phone" loading="lazy"></div></div><p class="cap">Hometown is a sample brand made for this study. Photos are licensed stand ins.</p></div></section>
'''+cta('cherries.jpg','Run this on your D2C site.')+'</main>'
page('hometown.html','Hometown cold brew concept study | Bling','A Bling concept study for a D2C single estate cold brew brand: brief, category read, picks and the finished website.','work.html',ht,dark=True,schema=[{"@type":"CreativeWork","name":"Hometown cold brew concept study","creator":{"@type":"Organization","name":"Bling"}}])

# ---------- machine readable
pages=['','how-it-works.html','work.html','pricing.html','about.html','faq.html','leegality.html','hometown.html']
open(OUT+'sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(f'<url><loc>{DOMAIN}/{p}</loc></url>' for p in pages)+'</urlset>')
open(OUT+'robots.txt','w').write(f'User-agent: *\nAllow: /\nSitemap: {DOMAIN}/sitemap.xml\n')
llm='# Bling\n\n> Bling builds premium websites for D2C and B2B brands in about three weeks. AI drafts every page from a written brand rulebook, then a senior designer finishes it by hand.\n\n## Pages\n'+''.join(f'- [{t}]({DOMAIN}/{h})\n' for h,t in NAVL)+f'- [Leegality concept study]({DOMAIN}/leegality.html)\n- [Hometown concept study]({DOMAIN}/hometown.html)\n\n## Answers\n'+''.join(f'\n### {q}\n{a}\n' for g,qs in FAQ for q,a in qs)
open(OUT+'llms.txt','w').write(llm)
print('built')
