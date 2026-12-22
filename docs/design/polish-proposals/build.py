# Builds index.html for the polish proposals board: python3 build.py
import json
P=[
('g','Give it a place','The Steam page promises a lantern-lit market town under an enormous Moon. In the game, five menu screens and both endings sit on one flat colour (#0e0c1d).'),
('title','The title screen is the market at night','Medium','menu',
 'Your store art already draws this scene in code. The menu has the same logo on an empty page, with the Moon at 112 px and eight rows of equal weight. A new player with no runs reads the Endless Week row as loudly as New Run.',
 ['The Moon at full size, over rooftops, lanterns and lit windows. The scene is a port of <code>art/steam/make_steam.py</code>, so it needs no new art.','One lantern lights for each Night you have reached, so the menu shows your progress.','The Moon changes face as you point at menu rows, using the eleven faces you already have.','New Run (or Continue) is the one big button. Your Dawn Thread stays as the marker.'],
 'Point at the menu rows and watch the Moon.','views-menu.ts, loom-gl.ts'),
('setup','New Run is a stall of satchels','Medium','setup',
 'Choosing how to owe the Moon should feel like picking up a bag. Today the thirteen satchels are thumbnails in a grid. On a new profile twelve are identical “???” boxes, over a half-empty screen.',
 ['Satchels hang from a rail. The one you pick comes down large, and its art can finally be seen.','Locked ones keep their silhouette and say what opens them, so there is something to want.','Training, Collection and Records share the same sky, with the camera at a different height. Going between them pans instead of cutting.'],
 'Pick any satchel, locked ones too.','views-menu.ts'),
('stall','Wilbur gets his stall back','Medium','shop',
 'Layout G stays as you picked it. The trouble is the big centre panel: two cards float in an empty box, and Wilbur, the best portrait in the game, is a 52 px stamp beside the title.',
 ['Inside the same panel: an awning, a counter, hanging lanterns and Wilbur behind his goods. The rail on each side does not move.','He still talks only when poked. He looks pleased when you pick something up.','Goods stand on the counter with their price tags, lit from above, so dark items like the Skipping Stone stop vanishing into a black window.'],
 'Click a ware, or poke Wilbur.','views-game.ts shopView, style.css'),
('end','Endings that fill the screen','Medium','win',
 'Winning a run and losing one share a layout: the same box in the middle of the same dark page. The writing is wonderful and the staging is not. On the win screen all six unlock names are also cut off.',
 ['<b>Paid:</b> dawn breaks, the lanterns go out, and the Moon shrinks and sheds a tear.','<b>Unpaid:</b> the Moon swells until it fills the sky and the windows go dark.','The statement of account sits to one side as a slip of paper, matching your receipts.'],
 'Switch between the two endings.','views-game.ts endView, scene-fx.ts'),
('g','Give it a cast','Collectors, the Moon and Wilbur are drawn at 256 px and up. During play a Collector is shown at 30 px, and the Moon isn’t on the round screen until the Reckoning.'),
('moon','The Moon watches you play','Medium','dusk',
 'The game is about owing the Moon, and until the final Reckoning it only appears between rounds. The right-hand panel is also 44 to 50% empty on every screen size I measured.',
 ['End the right panel where its content ends, and hang the Moon in the sky that frees up.','Its face follows the debt: smug, impatient, stunned, then paid.','It sinks as you spend Tallies while the sky warms, building on the dawn tint you already ship. You feel time running out without reading a counter.'],
 'Drag both sliders.','views-game.ts rightPanel, loom-bg.ts'),
('boss','Collectors make an entrance','Medium','boss',
 'A boss alarm plays, the screen wipes, and then a normal round appears with a 30 px icon in the corner. I recorded the arrival from the market: nothing on screen marks it as a boss fight. This was a Maybe on your motion board and was never settled.',
 ['Black silhouette, colour in three hard steps, name plate, rule. Two to three seconds, and any click skips it.','Then the Collector steps into the free corner on the right and stays there for the round.','The same routine works for all 31, using art you already have.'],
 'Choose a Collector to replay it.','scene-fx.ts, main.ts (leave)'),
('g','Give it rhythm','The Tally has excellent parts: hops, stitches, split-flap plates. They are spread around the edges of the screen and most play at one volume.'),
('tally','The count happens at the Loom','Large','tally',
 'You watch the Loom, but the numbers climb in the left panel. From the middle of the Loom to the Mult plate is about 480 px at 1440×900 and 715 px at 1920×1080. Trinkets fire in the far corner, with their labels landing on top of the Night heading.',
 ['When a Tally starts, everything but the Loom dims and the two plates drop in directly beneath it.','A trinket that fires steps down beside the Loom at full size, does its job and goes home.','Chips and Mult collide, the product hangs for a beat, then it lands on the scale.'],
 'Today is a real recording. Proposed uses the same Tally: 290 × 135.4 = 39,266.','main.ts playEvent, tally-fx.ts, juice.ts'),
('loud','Save the biggest hit for the biggest moment','Small','flash',
 'Every ×Mult gets the same full-screen white flash and red vignette, whether it is ×1.25 or ×5. When everything is the climax, paying the debt has nowhere left to go.',
 ['Four steps of impact, chosen by how much of the debt the hit is worth.','Only paying the debt off touches the whole screen, in gold.','The white flash goes. It hides the number at the moment you most want to read it.'],
 'Press them in order.','juice.ts xmultFx'),
('cloth','Every run weaves a cloth','Large','',
 'This is the one new idea here, and my favourite. You play on a loom and nothing is ever woven. Let each round add a band of cloth, its motif set by the patterns you scored and its colours by your suits.',
 ['It grows on a roller under the Loom during the run, and hangs beside the statement at the end.','A win finishes with a gold hem. A loss leaves the threads frayed where you stopped.','No two are alike, so Records becomes a wall of cloths and a run has a picture worth sharing.'],
 'Weave a few. Every band is one round.','new cloth.ts, tally-card.ts'),
('g','Let it be read','Small text and small art are doing the most damage to an otherwise beautiful round screen.'),
('left','A left panel that shows the art','Small','',
 'At 1440×900, a common laptop window, a long Collector rule makes the left panel overflow by 76 px and pushes your Fortune slots out of sight. Where they do fit, a 256 px drawing is shown at 30 px in a slot 137 px wide.',
 ['The Collector’s portrait goes to 72 px and its rule is said once.','Fortunes are drawn at 64 px, twice today’s size.','The brass scale stays, beside its figures as on your compact layout. Chips × Mult folds away until there is something to count.'],
 '','views-game.ts leftPanel'),
('type','Five sizes of type, with a floor','Small','',
 'Your design language sets a 15 px floor for reading text. At 1440×900 the round screen uses about 36 different sizes, and roughly 75 to 79 of its 86 to 91 pieces of text are under 15 px. The smallest is 7 px. A Steam Deck window gets larger text than a bigger laptop does.',
 ['Five sizes: 13 for labels, 15 for reading, 18 for names, 24 for numbers, 36 for titles.','Text scales up with the window and never drops as it grows.','Fraunces and JetBrains Mono stay.'],
 '','style.css, stage.ts'),
('shelf','The Collection is a cabinet','Medium','col',
 'On a new profile this is a wall of black shapes on black, each in a red border. Your palette keeps red for danger and debt. It should be the screen that makes you want one more run.',
 ['Shelves, with each found item lit from above.','Missing ones show as indigo silhouettes you can almost make out.','The item you pick is shown at its full 256 px, with its rule.'],
 'Pick an item from the shelf.','views-menu.ts collectionView'),
]
FIX=[
('Fortune slots vanish on Collector rounds','At 1440×900 the left panel needs 714 px and has 638. The slots are below the edge, and only scrolling the panel reaches them.'),
('A tile’s tooltip covers the Loom during a Tally','Place the last tile, leave the pointer there and press Space. The tooltip sat over the Loom for nearly two seconds of the count. The earlier audit put this down to test clicks, but it happens with ordinary mouse movement.'),
('Mult is two colours','The plate in the round panel is coral (#ff8a6e). Popups, rules and the Patterns window use violet (#c98cf2), as your design language says.'),
('The running total shows tenths','It reads “10,862.4” while counting. Whole numbers are easier to follow.'),
('“Lv 1” wraps onto two lines','On every Spirit Tile in the top rack, at 7 to 11 px.'),
('Unlock names are cut off on the win screen','“Scribe’s …”, “Hollow …”, “8 …”: all six in my run.'),
('Goods start low on a phone','At 390×844 the first ware begins 660 px down, under the Fortunes, Wilbur and four buttons.'),
('How to Play hides its button','The sheet scrolls at all three desktop sizes I tried, so its buttons are cut off by the bottom edge or hidden below it.'),
]
FIX_IDS=['fix-fortune', 'fix-tooltip', 'fix-mult', 'fix-tenths', 'fix-lv', 'fix-unlocks', 'fix-phone', 'fix-howto'] # keys of saved notes: never reuse or rename
def note(i,t,lab='Your notes',ph='What you like, what to change'):
    return f'<label class="note"><span>{lab}<span class="sr">: {t}</span></span><textarea id="n-{i}" data-id="{i}" data-t="{t}" rows="2" maxlength="8000" placeholder="{ph}"></textarea></label>'
def stage(i,now):
    seg='' if not now else f'<div class="seg" role="group" aria-label="Compare"><button data-v="now" aria-pressed="false">Today</button><button data-v="new" aria-pressed="true">Proposed</button></div>'
    img=f'<div class="now" hidden><img loading="lazy" src="img/now-{now}.webp" alt="The screen as it is today"></div>' if now and now!='tally' else ('<div class="now" hidden><div id="reel" role="img" aria-label="Recording of a Tally in the current game"></div></div>' if now else '')
    return seg,img
o=[];n=0
for p in P:
    if p[0]=='g': o.append(f'<div class="group"><h2>{p[1]}</h2><p>{p[2]}</p></div>');continue
    i,t,size,now,why,ch,tip,files=p;n+=1
    seg,img=stage(i,now)
    ctl=f'<div class="ctl">{seg}<div class="extra" id="x-{i}"></div></div>'
    o.append(f'''<section id="{i}" class="prop"><div class="stage" id="s-{i}">{img}<div class="new"></div></div>{ctl}
<div class="txt"><div><h3>{t}</h3><p>{why}</p>{f'<p class="tip">{tip}</p>' if tip else ''}</div><div><ul>{''.join(f'<li>{c}</li>' for c in ch)}</ul><p class="meta">{size} job · {files}</p>
<fieldset class="vote" data-id="{i}" data-t="{t}"><legend class="sr">Your call on: {t}</legend>{''.join(f'<label><input type="radio" id="v-{i}-{v}" name="v-{i}" value="{v}"><span>{v}</span></label>' for v in ('Yes','Maybe','Skip'))}</fieldset>{note(i,t)}</div></div></section>''')
fix=''.join(f'<li><b>{a}</b><span>{b}</span>{note(i,a)}</li>' for i,(a,b) in zip(FIX_IDS,FIX,strict=True))
h=open('page.html').read().replace('{{PROPS}}','\n'.join(o)).replace('{{FIX}}',fix).replace('{{ALL}}',note('overall','Overall','Anything else','Overall thoughts, or something I missed'))
open('index.html','w').write(h);print(n,'proposals',len(h))
# The published page is one file: every committed picture and board.js inlined. It is written to dist/ (not committed).
import base64,os,re,subprocess
D={}
for f in sorted(subprocess.check_output(['git','ls-files','img'],text=True).split()):
    k,x=os.path.basename(f).rsplit('.',1);D[k]=f'data:image/{x};base64,'+base64.b64encode(open(f,'rb').read()).decode()
s=re.sub(r'img/([\w-]+)\.(webp|png)',lambda m:D[m[1]] if m[1] in D else m[0],h)
j=open('board.js').read().replace("const I=n=>`img/${n}.webp`","const PICS="+json.dumps(D)+",I=n=>PICS[n]").replace('src="img/title.png"','src="${I(\'title\')}"')
s=s.replace('<script src="board.js"></script>','<script>\n'+j+'\n</script>')
os.makedirs('dist',exist_ok=True);open('dist/index.html','w').write(s);print('dist',len(s),'left over:',re.findall(r'img/[\w$]+',s))
