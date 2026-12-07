// Wilbur's running gags: threads that build over the Nights of a single run.
//
// Each run picks three of the six gags (from the run's seed, so a saved run keeps them) and each one escalates with the Night: a
// line for Night 1 up to a payoff on Night 8. A gag speaks at most once per Night, in place of an ordinary greeting, so over a run
// the player watches it grow. The story (merchant-story.ts) takes precedence over a gag on the visit it is told.
//
// A stage is one line; a few carry a second line (`then`) that comes when the player pokes his portrait, like a story beat.

import type { Mood, StoryLine } from './merchant-story';

export interface GagStage { mood: Mood; say: string; then?: StoryLine }
export interface Gag { id: string; title: string; stages: GagStage[] }

const O = 'open', G = 'glad', W = 'wry', S = 'sour';
const st = (mood: Mood, say: string, then?: [Mood, string]): GagStage => ({ mood, say, then: then ? { mood: then[0], say: then[1] } : undefined });

export const GAGS: Gag[] = [
  {
    id: 'tank', title: 'Gerald the oxygen tank',
    stages: [
      st(O, 'Do not mind the hissing. That is the oxygen tank. It does that. A gentle, reassuring hiss. Like a snake with good intentions.'),
      st(W, 'The tank has started to hiss a little louder. I have named him Gerald. He responds to kindness. And a firm tap.'),
      st(O, 'I tapped Gerald with a spoon this morning and he stopped hissing for an entire hour. We are making progress. I think he likes me.'),
      st(W, 'My voice is a touch higher than usual, is it not? It is the tank. Gerald is going through a phase. I have cut back on bad news.'),
      st(S, 'Gerald has begun whistling. A cheerful tune. Possibly a hymn. I am starting to find it a little ominous, in all honesty.'),
      st(S, 'Gerald is leaking quite a lot now. I can tell by how floaty I am. Please do not lean on the counter. It is the last thing keeping me down.'),
      st(W, 'I have wrapped Gerald in a scarf. I do not think it helps. But he looks dapper. That is half of survival.'),
      st(G, 'Friend, I looked inside Gerald. It is not oxygen. It is soup. Leek and potato. I have been breathing the Moon\'s own air this entire time.',
        [O, 'It is, as it turns out, perfectly fine. I have never felt better. I shall not tell Gerald. He is very proud of his work.']),
    ],
  },
  {
    id: 'radio', title: 'The radio',
    stages: [
      st(O, 'I have been listening for a signal from home. So far: static. Lovely, rich, expressive static. I am convinced it is saying something.'),
      st(W, 'I picked up a voice last night! A man selling carpets. Very persuasive. I have no use for a carpet, but I took his number.'),
      st(O, 'The radio gave me a weather report tonight. For a place called Lower Snodsbury. Light rain. I looked up. No rain. Lower Snodsbury is a liar.'),
      st(W, 'The radio played a waltz this morning. Then a man coughed. Then another waltz. I think it is somebody\'s wireless, playing to an empty room. I felt a kinship.'),
      st(O, 'I have rebuilt the antenna from a coat hanger and a spoon. A worse antenna, but a more dignified one. I picked up a distant opera!'),
      st(S, 'The opera stopped halfway through the last act. I have been sitting here ever since, waiting for the ending. It is the longest wait of my life.'),
      st(W, 'This morning the radio said, quite distinctly, "Wilbur?" Then static. I said "Hello?" Then more static. I am fairly sure it was a mistake. I am fairly sure.'),
      st(G, 'Friend, I solved it! The signal is the Moon! She hums while she does the books. That is the opera. She does a lovely waltz.',
        [O, 'I shall not tell her. It would embarrass us both. I will go on listening. Quietly. With tea.']),
    ],
  },
  {
    id: 'samples', title: 'Free samples',
    stages: [
      st(G, 'Free sample? It is a freeze-dried ration from the wreck. Very nutritious. Slightly lunar. Take two. They go out of date in about a decade.'),
      st(O, 'Another free sample! A nice dry biscuit. Do not look at the label. It says "Emergency, Sailors Only". We are all sailors, in a sense.'),
      st(W, 'Tonight\'s sample is a small gray cube. It is fortified. I cannot say with what. Hold it in your mouth for a while and think of England.'),
      st(O, 'I have introduced a sample flight: three cubes, a wafer, and a surprise. The surprise is that it is not food. It is a button. People keep taking it.'),
      st(W, 'One of last night\'s samples has begun to move. I am not concerned. I have named it. It will be fine. Please leave it a little room.'),
      st(S, 'The samples have formed a committee. They have drawn up a list of demands. I am reading it carefully. Most concern humidity.'),
      st(O, 'The samples are staging a protest outside the stall. Rather orderly, I must say. They have signs. I have given them tea.'),
      st(G, 'The samples have chosen a leader, and I am to negotiate. I have offered them a discount. They have agreed, provided they are never eaten. A fair deal.',
        [W, 'Do not eat the samples. I cannot stress this enough. They have lawyers.']),
    ],
  },
  {
    id: 'recorder', title: 'The flight recorder',
    stages: [
      st(O, 'I recovered the flight recorder from the wreck! I shall play it to you in installments. Night one. Hush. "Mark Four, all systems nominal. Tea tray secure."'),
      st(W, 'The flight recorder, part two. "Passing the clouds. Beautiful. I am weeping. The tea is still hot." I remember that part fondly.'),
      st(O, 'Recorder, part three: "Past the point of no return. Which, in hindsight, was the point of the whole exercise."'),
      st(W, 'Part four: "The Moon looks larger than expected. Marvelous. Faintly menacing. Nothing to worry about."'),
      st(O, 'Part five: "Beginning final approach. I have remembered I left the landing gear in the study. Not a problem. I shall improvise."'),
      st(S, 'Part six: "I am now going slightly faster than the Moon was planning for. Oh dear. Oh dear, oh dear. Where is my hat."'),
      st(S, 'Part seven. "Brace. Brace for a gentle landing. I said GENTLE. I am speaking to you, Mark Four." There is a pause of some length.'),
      st(G, 'The final part. A very long, very enthusiastic "OOOOH". A thud. Then, three days later, me saying, "Hello? Is anyone there?" That is where we met, in a way.',
        [O, 'It is the finest recording I own. Please buy something. I should like to afford a second copy.']),
    ],
  },
  {
    id: 'tab', title: 'The tab',
    stages: [
      st(O, 'Do you know, I believe I owe you a biscuit. From last time. I shall add it to the tab. I keep a tab. It is on my cuff.'),
      st(W, 'The tab now reads: one biscuit, one cup of tea. I am nothing if not a man of my word, at least on my cuff.'),
      st(O, 'Tab update: one biscuit, two teas, and an apology. I was rude about your hat. I take it back. It is a marvelous hat.'),
      st(W, 'The tab has outgrown my cuff. It now covers my sleeve. One biscuit, three teas, an apology, and a small loan of dignity.'),
      st(S, 'I have run out of sleeve. The tab now continues on my trousers. Do not stare. I am being very brave about it.'),
      st(O, 'The tab is a matter of public interest. A passing lantern asked about it. I told it the total. It dimmed.'),
      st(W, 'I totaled the tab: a biscuit, five teas, two apologies, a hat, a favor, and a third of a rocket. I cannot afford it. I may have to sell the rocket. Wait.'),
      st(G, 'Time to settle up! Here. Take this napkin. It says "Wilbur Fizzlebottom owes you everything." I have signed it. It is legally binding.',
        [O, 'Frame it. It is the most valuable thing I own. Worth, I should say, roughly one biscuit.']),
    ],
  },
  {
    id: 'stall', title: 'Improvements to the stall',
    stages: [
      st(O, 'You may notice an improvement to the stall. A small bell. It rings when you come in. It has been ringing since you came in. I cannot get it to stop.'),
      st(W, 'Tonight, a sign. It says "OPEN". Seen from the other side, it says "NEPO". I am told this is confusing. I find it mysterious.'),
      st(O, 'New this evening: a welcome mat. I made it from an old parachute. It is a little too enthusiastic about being trampled. It leaps back up.'),
      st(W, 'I have added a velvet rope, for queuing. There has never been a queue. But I feel it sets the tone. People respect a rope.'),
      st(O, 'Improvement five: a small fountain. It is a bucket with a hole in it. The effect is largely the same. Very soothing, and a little damp.'),
      st(W, 'I have built a second story. A very small second story. It holds one chair and a great deal of ambition.'),
      st(S, 'The second story has begun to lean. I have added a third to balance it. The third leans the other way. I think they are having a conversation.'),
      st(G, 'Behold! The stall is complete: bell, sign, mat, rope, fountain, and a moat! I have no idea what the moat is protecting. But it is magnificent.',
        [W, 'Do mind the moat. It is mostly shallow. Mostly.']),
    ],
  },
];

export const GAGS_PER_RUN = 3;
/** The last Night with a gag stage (the payoff). */
export const GAG_NIGHTS = 8;

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

/** The gags running in this run: three of the six, chosen by the run's seed so a saved run keeps them. */
export function activeGags(seed: string): string[] {
  return [...GAGS].sort((a, b) => hash(`${seed}:${a.id}`) - hash(`${seed}:${b.id}`)).slice(0, GAGS_PER_RUN).map((g) => g.id);
}

/**
 * The gag that speaks at this market, if any: one of the run's gags that has not spoken yet this Night, picked at random,
 * said at the stage for the Night. `told` is each gag's last Night spoken (kept on the run).
 */
export function pickGag(o: { seed: string; night: number; told: Record<string, number>; chance?: number }, rnd: () => number = Math.random): { id: string; stage: GagStage } | null {
  if (o.night < 1 || o.night > GAG_NIGHTS) return null;
  const due = activeGags(o.seed).filter((id) => (o.told[id] ?? 0) < o.night);
  if (!due.length || rnd() >= (o.chance ?? 0.7)) return null;
  const id = due[Math.floor(rnd() * due.length)];
  return { id, stage: GAGS.find((g) => g.id === id)!.stages[o.night - 1] };
}
