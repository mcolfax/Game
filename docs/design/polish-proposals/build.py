# Builds index.html for the polish proposals board: python3 build.py (from this folder, after npm ci)
# Round one is in git history (commit c880cc0) and its answers are in the page's database, without the r2- prefix.
import base64,json,os,re,subprocess
# id, title, size, today's picture, what the developer said, intro, changes, tip, files, notes prompt
P=[
('g','Places','The title screen, New Run and the market, redrawn from your notes.'),
('title','The title screen is the market at night','Medium','menu',
 ['The Moon looks too blurry','No face change on hover','We lose the quips'],
 'The blur was my mistake. Her art is 90 pixels wide, and I had stretched it to one and a half times that. She now sits on whole pixels.',
 ['<b>Large</b> is 540 px, with the drawing’s detail doubled in code. If you like that size, I’d have her redrawn properly for it.','<b>Medium</b> is 360 px and is exactly today’s drawing.','Her face never changes. The quips are back, one per row, in the same words as now.','New Run is the one big button. All eight rows are here, including the locked one.'],
 'Point at the rows to hear her.','views-menu.ts, moon-talk.ts','Which Moon size? Anything else to change?'),
('setup','New Run is a stall of satchels','Medium','setup',
 ['The bar and strings look bland. Come up with something better'],
 'Three replacements, all showing the real thirteen satchels. I’d build the niches: the satchels are biggest there, nothing dangles, and an empty lit niche shows which one you’ve taken.',
 ['<b>Lit niches:</b> a peddler’s cabinet. Open satchels glow, locked ones wait in the dark, and your pick stands on the counter.','<b>Under the eaves:</b> a tiled roof, indigo shop curtains and braided cords on iron hooks. This is the closest to round one.','<b>On the counter:</b> two steps of goods under a striped awning, matching Wilbur’s stall.'],
 'Switch stalls, then pick a satchel.','views-menu.ts','Niches, eaves or counter?'),
('stall','Wilbur gets his stall back','Medium','shop',
 ['Don’t need Wilbur twice','Where do his quips live?','Show more items','Show more packs'],
 'Wilbur is only in the stall now. The small portrait beside the title is gone, and his words come out of him.',
 ['His quip opens beside him. Poke him for the next one. When he has something new and the bubble is closed, a gold “!” waits by his shoulder.','<b>Goods:</b> 2 is normal, 3 comes with Night Bazaar, and 4 is the most the rules allow, in one challenge.','<b>Packs:</b> 2 is normal. Each Spirit Pack tag adds one, so from 3 up they become rows that keep their names readable.','The item you pick up is explained on the counter front, so the cards can be all picture.'],
 'Poke Wilbur, then try 4 goods and 4 packs.','views-game.ts shopView, style.css','What still needs work?'),
('g','The round','These four are meant to be judged together. All of them run on real panels from the game, over the game’s real live backgrounds.'),
('boss','Collectors make an entrance','Medium','boss',
 ['Better transition to the Loom','Keep today’s top-left card','No portrait bottom right','I like the custom backgrounds'],
 'There’s no cut any more. The Collector’s own background is there from the first frame, dark at first. It lights up with them and stays for the round.',
 ['The portrait and the name plate shrink into today’s Collector card, so your eye is led to where the rule lives.','While they fly, the Loom drops in and the panels slide into place around it.','The top-left card is exactly today’s. The portrait at bottom right is gone.','About three seconds. A click skips it.'],
 'Choose a Collector to replay it.','scene-fx.ts, main.ts (leave), loom-bg.ts','How does the hand-off feel?'),
('tally','The count happens at the Loom','Large','tally',
 ['The scale should fill too','Chips × Mult should update in the background'],
 'Both happen now. The left panel stays lit while the count plays at the Loom, and the rest dims.',
 ['The scale fills line by line and tips when the debt is covered. No coins fly across the screen.','The panel’s Chips and Mult change in step with the big plates.','The paid total lands on the scale at the end, in whole numbers.'],
 'Today is a real recording. Proposed uses similar numbers: 290 × 135.4 = 39,266.','main.ts playEvent, tally-fx.ts, icons.ts scaleSet','Is the left panel the right brightness?'),
('loud','Save the biggest hit for the biggest moment','Small','flash',
 ['Show it with the new count above'],
 'This is the same Tally, played against three different debts. Each hit is sized by how much of the debt it’s worth, so the same ×2.55 is a nudge at 600,000 and a blow at 30,000.',
 ['<b>Nudge</b>, under 4% of the debt: the number hops.','<b>Knock</b>, 4 to 25%: sparks from the plate.','<b>Blow</b>, over 25%: more sparks, and the Loom jolts.','<b>Debt paid:</b> the only one that takes the whole screen, in gold.'],
 'Play all three. The label above the Loom names each step.','juice.ts xmultFx','Are the steps far enough apart?'),
('left','A left panel that fits','Small','ferry',
 ['Show how this plays with the other ideas','I like today’s lanterns. Include refined ones'],
 'Here is the whole round together: your Collector card, the new count, the scale, the impact steps and the slimmer panel. Even with the longest rule, everything fits at 1440×900.',
 ['<b>New: the lanterns.</b> Same idea as today, redrawn as pixel art on a sagging cord. The round you’re in glows and sways, finished ones have burnt out, and the next ones hang dark. The Collector’s is larger and red.','The Collector card keeps today’s layout: heading, icon, name, rule.','The scale sits beside its figures instead of above them. That saved height is what brings the Fortunes back.','Fortunes are drawn at 64 px, more than twice today’s size.','Type uses the five sizes you approved.'],
 'Switch rounds to see the lanterns change, then play the Tally.','views-game.ts leftPanel, style.css','How are the lanterns?'),
('g','The keepsake','You asked where the cloth lives, when it appears and what happens next.'),
('cloth','Every run weaves a cloth','Large','',
 ['Where does it live?','When does it show up?','What happens next?'],
 'It’s a keepsake with no effect on play, so it can’t upset the balance. You meet it four times.',
 ['<b>In a round:</b> it hangs in the empty foot of the right panel, showing your last few rounds. It doesn’t move while you play.','<b>Round settled:</b> one new band weaves in beside the receipt, set by your best pattern and main suit. This is the moment it grows.','<b>Run ends:</b> the whole cloth unrolls beside the statement. A win gets a gold hem, a loss is left frayed.','<b>In Records:</b> a new Cloths tab keeps them all. Point at a band to see its round.'],
 'Step through the four moments.','new cloth.ts, views-game.ts, views-menu.ts, profile.ts','Worth building? Any moment you’d drop?'),
]
OK=[('Five sizes of type, with a floor','Yes. It touches every screen, so I’d build it together with the left panel.'),('The Collection is a cabinet','Yes. It stands alone, so it can be built any time.'),('Endings that fill the screen','Skipped. The endings stay as they are.'),('The Moon watches you play','Skipped. She stays off the round screen.')]
FIX=json.load(open('fixes.json'))
def note(i,t,lab='Your notes',ph=''):
    return f'<label class="note"><span>{lab}<span class="sr">: {t}</span></span><textarea id="n-{i}" data-id="{i}" data-t="{t}" rows="2" maxlength="8000" placeholder="{ph}"></textarea></label>'
o=[]
for p in P:
    if p[0]=='g': o.append(f'<div class="group"><h2>{p[1]}</h2><p>{p[2]}</p></div>');continue
    i,t,size,now,said,why,ch,tip,files,ph=p;k='r2-'+i
    seg='' if not now else '<div class="seg" role="group" aria-label="Compare"><button data-v="now" aria-pressed="false">Today</button><button data-v="new" aria-pressed="true">Proposed</button></div>'
    img='' if not now else '<div class="now" hidden><div id="reel" role="img" aria-label="Recording of a Tally in the current game"></div></div>' if now=='tally' else f'<div class="now" hidden><img loading="lazy" src="img/now-{now}.webp" alt="The screen as it is today"></div>'
    o.append(f'''<section id="{i}" class="prop"><div class="stage" id="s-{i}">{img}<div class="new"></div></div><div class="ctl">{seg}<div class="extra" id="x-{i}"></div></div>
<div class="txt"><div><h3>{t}</h3><p class="said"><span>You said</span> {' · '.join(said)}</p><p>{why}</p><p class="tip">{tip}</p></div><div><ul>{''.join(f'<li>{c}</li>' for c in ch)}</ul><p class="meta">{size} job · {files}</p>
<fieldset class="vote" data-id="{k}" data-t="{t}"><legend class="sr">Your call on: {t}</legend>{''.join(f'<label><input type="radio" id="v-{k}-{v}" name="v-{k}" value="{v}"><span>{v}</span></label>' for v in ('Yes','Maybe','Skip'))}</fieldset>{note(k,t,ph=ph)}</div></div></section>''')
li=lambda L:''.join(f'<li><b>{a}</b><span>{b}</span></li>' for a,b in L)
h=open('page.html').read().replace('{{PROPS}}','\n'.join(o)).replace('{{OK}}',li(OK)).replace('{{FIX}}',li(FIX)).replace('{{ALL}}',note('r2-overall','Overall','Anything else','Overall thoughts, or something I missed'))
open('index.html','w').write(h);print(len(h))
# The Collectors' backgrounds are the game's own code, bundled.
subprocess.check_call(['npx','esbuild','../../../src/ui/loom-scenes.ts','--bundle','--minify','--format=iife','--global-name=SC','--log-level=error','--outfile=scenes.js'])
# The published page is one file: every picture and script it uses, inlined. It is written to dist/ (not committed).
j=open('board.js').read();D={}
src=h+j
for f in sorted(os.listdir('img')):
    n,x=f.rsplit('.',1);D[n]=f'data:image/{x};base64,'+base64.b64encode(open('img/'+f,'rb').read()).decode()
# Only pictures the page can ask for: names written out in board.js or index.html, and the families it builds names for.
D={k:v for k,v in D.items() if k in ('title','moon-a','moon-b') or re.search(r'(?<![\w-])'+re.escape(k)+r'(?![\w-])',src) or k.startswith(('ui-','satchel-','c-','t-','pk-','sc-'))}
s=re.sub(r'img/([\w-]+)\.(webp|png)',lambda m:D[m[1]] if m[1] in D and 'now' in m[1] else m[0],h)
a="const I=n=>`img/${n}.webp`";assert a in j
j=j.replace(a,"const PICS="+json.dumps(D)+",I=n=>PICS[n]??console.error('missing picture',n)").replace('src="img/title.png"','src="${I(\'title\')}"')
s=s.replace('<script src="scenes.js"></script><script src="board.js"></script>','<script>\n'+open('scenes.js').read()+'\n'+j+'\n</script>')
os.makedirs('dist',exist_ok=True);open('dist/index.html','w').write(s);print('dist',len(s),'left over:',re.findall(r'img/[\w$-]+',s))
