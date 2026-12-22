// Chapter four: everything said in Penny Row. Same shape as apple.js.
const o = text => ({ who: 'odile', text }), b = text => ({ who: 'bram', text }), w = text => ({ who: 'wick', text }), n = text => ({ who: '', text });
const like = (h, v = 1) => M => { M.trust[h] += v; }, say = (key, v, ...f) => M => { M.said[key] = v; f.forEach(g => g(M)); };

export const TOROW = [
  w('Um. So. It\'s just mine left.'),
  o('PENNY ROW! At last! I have been so patient!'),
  w('We could do yours again. I liked the fish.'),
  b('You have the key in your hand, Wick. You have had it in your hand since the bridge.'),
  n('(He looks at it. He looks as if he would like it to be somebody else\'s hand.)'),
  w('...It\'s this way. You have to go round the bit that isn\'t there.'),
];
export const ROWARRIVE = [
  { ...n('(It smells of salt and pencil sharpenings. The sea is a clean sheet of paper, and somebody is still drawing the waves.)'), snd: 'scratch' },
  w('Ta-da. That\'s... yeah. That\'s all there is.'),
  o('It is so NEAT! Where is the rest of it?'),
  w('They ran out of paint, I guess. It goes orange house, green house, yellow house, pink house, then nothing. I\'m from right about where the nothing starts.'),
  b('I have walked past this town for years. I always took it for fog.'),
  { ask: [
    { say: 'I like the bit with no color.', do: like('wick', 2), then: [w('You do? ...Yeah? You can sort of decide what color it is. I always did the sea green.')] },
    { say: 'Who drew all this?', do: like('bram'), then: [b('Somebody with a deadline. But look at the gulls. Nobody asked for gulls. Somebody stayed late for those.')] },
    { say: '(Blow on the sea.)', do: like('odile'), then: [n('(The nearest wave smudges a little, and straightens its hat.)'), o('AGAIN! Harder! Make a TIDE!')] },
  ] },
  w('Mine\'s the pink one. I\'ve got the key. I\'ll just be over there. Not opening it.'),
];
export const PENNY = {
  wick: [[
    w('So this is the door. That\'s the key. It fits. I tried it, and then I took it out again really fast.'),
    w('What if I open it and nobody drew an inside?'),
    { ask: [
      { say: 'Then we\'ll draw one.', do: like('wick', 2), then: [w('...With, like, a table?'), w('Okay. If it\'s empty I want a table. And a window that\'s a bit too high up.')] },
      { say: 'What do you remember?', do: like('wick'), then: [w('Somebody taught me knives right here. On this wall. And cheating at cards. And you do the potatoes LAST, or they go sad.'), w('I remember all of it except who.')] },
      { say: 'You don\'t have to open it.', do: like('wick'), then: [w('I know. I know I don\'t. That\'s the first time anybody\'s said that, though.')] },
    ] },
    M => M.said.pocket ? [w('Have you still got it? The thing I gave you. The truth. In your pocket.'), n('(You turn out your pocket. There is nothing in it, right where you put it.)'), w('...Hang on to it a bit longer. I\'m going to want it back, okay? Just not until I\'m inside.')] : [w('Look. Hold my arm up to the light. See? You can read the street sign through it.'), n('(You can.)')],
    w('Tell me when you want to do the door. Just point at it. I\'ll be brave at the same time as you.'),
  ], [w('That\'s the wall I learned knives on. The holes are still there. Mine are the ones in the flower box.')], [w('Is it weird to be scared of a house? It\'s PINK.')]],
  odile: [[
    o('I have challenged the sea! It is considering it!'),
    o('Do you know, I like it here! Everything is about to HAPPEN! It is a whole town standing on its toes!'),
    { ask: [
      { say: 'You\'re good at waiting.', do: like('odile', 2), then: [o('I am NOT! I am TERRIBLE at it! I have simply had a great deal of it!'), o('I shall tell you a secret, Hand. I practiced standing nobly, so that nobody would see that it was waiting.')] },
      { say: 'Are you still angry with Bram?', do: like('bram'), then: [o('FURIOUS! I have knitted him a hat!'), M => M.said.forgive === 'angry' ? o('It is a very ANGRY hat!') : o('It is a very uncomfortable hat!')] },
      { say: 'How is Wick doing?', do: like('wick'), then: [o('He is making more jokes than usual. I have been laughing at all of them. Some of them were NOT GOOD.'), o('...He weighs less than his boots, Hand. I picked him up over a puddle. There was hardly anybody there.')] },
    ] },
  ], [o('I waved at a boat! It had not been given anybody to wave back! So I waved for BOTH of us!')], [o('If I hold my shield up here, the wind draws a line round it! LOOK! I have an OUTLINE!')]],
  bram: [[
    b('I have been trying the truth all day. It is very bracing. I told a gull it was only two lines and a dot.'),
    b('It took it well. Better than I did.'),
    { ask: [
      { say: 'Can you help Wick?', do: like('bram', 2), then: [b('I looked at his arm last night, while he was asleep. It isn\'t a wound. There is nothing there to mend.'), b('He is not hurt. He is unfinished, and something that was holding the edges together has been forgotten. I haven\'t a jar for that.')] },
      { say: 'Have you been here before?', do: like('bram'), then: [b('Once. I came with news, and there was nobody to give it to. So I stood on this quay and told it to the sea.'), b('The sea hadn\'t been inked in yet. I don\'t suppose it heard.')] },
      { say: 'Nice hat.', do: like('odile'), then: [b('It has a pin in it. I am told that the pin is deliberate.')] },
    ] },
    b('Keep near him, when he opens that door. Not in front. He\'ll say that he\'s fine. He learned that from me.'),
  ], [b('There is an easel at the end of the pier. I thought about sitting down at it. It isn\'t my chair.')], [b('A sea with no color is a very restful thing. It is like being told that you needn\'t have an opinion.')]],
  sign: [[n('(A street sign, PENNY ROW. It has been taken off a wall somewhere and nailed over this one door.)'), n('(Who puts a street sign over a door?)')], [n('(One of the nails is a hairpin.)')]],
  scope: [[n('(A telescope that wants a penny. You haven\'t got one. It thinks about it, and lets you look anyway.)'), n('(There is the castle. There is somebody on the wall, leaning on a door with all their weight, the way you hold one shut in a storm.)'), n('(They have got very big gloves on. They look tired.)')], [n('(They are still there. They have changed shoulders.)')]],
  anchor: [[n('(A ship\'s anchor, with no ship. There is a label on it: HOLD THIS.)')], [n('(Just the label now. You hold it. It seems to be what it wanted.)')]],
  easel: [[n('(Somebody has been painting the sea, one wave at a time, and has got about halfway. The paint is wet.)'), n('(There is a note: THEY SAY THE OCEAN IS CUT. I AM DOING IT ON MY LUNCH. - T.)')], [n('(You sit at the end of the pier with your feet over the paper. A wave is drawn, and another. Nobody needs you for anything.)')], [n('(There is one more wave than there was.)')]],
  shop: [[n('(A shop, or the place where one was going to go. The man behind the counter has been drawn as far as the apron. He looks up as if he has been waiting for this for a very long time.)'), n('(\'...Fish?\' he says.)'), { ask: [
    { say: 'Yes, please.', do: like('wick'), then: [n('(His whole face lights up. He hasn\'t got any fish. Nobody drew any. He looks for them anyway, on every shelf, twice.)'), n('(It was his only line. He said it perfectly.)')] },
    { say: 'You said that beautifully.', do: like('bram'), then: [n('(He goes pink. He has never had any pink before.)')] },
    { say: 'Not today, thank you.', then: [n('(He nods. He writes that down. It is the first thing on the page.)')] },
  ] }], [n('(\'...Fish?\' he says. He has been practicing. There was a pause in it this time.)')], [n('(You say, \'Fish.\' He says, \'Fish!\' You have both had a lovely time.)')]],
  backs: [[n('(Notes, pinned to the back of the green house, one under the other.)'), n('(WE ARE OVER BY 2K. LOSE THE BOY.)'), n('(NO. - T.)'), n('(THEN LOSE HIS SISTER.)'), n('(There is a coffee ring under that one, and no answer.)')], [n('(You look again, in case somebody has answered. The coffee ring is still wet.)')]],
};
const give = (id, who, found, thanks) => [n(found), { ask: [
  { say: `Give it to ${who[0].toUpperCase() + who.slice(1)}.`, do: M => { M.own.push(id); M.gear[who].weapon = id; }, then: thanks },
  { say: 'Keep it for later.', do: M => { M.own.push(id); }, then: [n('(Into the pocket it goes. Look under Gear in the menu.)')] },
] }];
export const PENNYGIFTS = {
  r_anchor: ['anchor', give('anchor', 'odile', '(THE ANCHOR comes up in one hand. It is about as heavy as a promise.)', [o('I can throw this at somebody and then PULL THEM TOWARD ME! It is just like making FRIENDS!')])],
  r_easel: ['brush', give('brush', 'bram', '(The BRUSH is as long as a broom. The ink on it stands up by itself, if you ask it to.)', [b('It makes a wall, and by the next turn it has dried and gone. I like a wall that knows when to leave.')])],
  r_shop: ['plane', give('plane', 'wick', '(He pushes something over the counter, wrapped in newspaper. It IS newspaper. It is THE PAPER PLANE.)', [w('It comes BACK! I threw it, and it went round, and it came BACK!'), n('(He is quiet for a second.)'), w('I didn\'t know things did that.')])],
};
// Opening the door, or trying to.
export const KEYHOLE = [
  w('Okay. Okay okay okay. Key.'),
  { ...n('(The key goes in. All along the street, every pencil line stops moving.)'), snd: 'scratch' },
  { ask: [
    { say: 'I\'m right here.', do: like('wick', 2), then: [w('Right here right here? ...Okay. You are. Hi.')] },
    { say: 'On three. One, two...', do: like('odile'), then: [o('THREE!'), w('You can\'t just SAY it!')] },
    { say: '(Put your hand over his.)', do: like('wick'), then: [n('(Yours goes a little way into his. He pretends that it didn\'t.)')] },
  ] },
  n('(\'EXTRA!\' somebody shouts behind you. \'EXTRA! NOTHING IN THERE! NOTHING TO SEE!\')'),
  b('Ah. I don\'t think that door was meant to be opened. I think it was meant to be forgotten.'),
  b('And mind yourselves. Nothing gets rubbed out here. Whatever we do, there will be a pencil of us doing it again.'),
  o('Then there will be TWO of me! They are DOOMED! WEAPONS!'),
];
export const PENNYTIME = [
  { ...n('(The thing they cut looks down at the stamp on its stomach. You rub it with your thumb, and it comes off.)'), snd: 'hush' },
  n('(It thinks about that. Then it lets itself down into the sea, very carefully, and wherever it touches, the sea turns blue.)'),
  o('It only wanted to be IN it!'),
  w('...Yeah.'),
  { ...n('(The ink runs up the street, house by house. Behind you, a lock clicks. The door opens on its own.)'), snd: 'thud' },
  w('There\'s an inside.'),
  n('(It is one room. A table, two chairs, two bowls. A pan on the stove. By the wall, somebody has marked how tall two people were.)'),
  w('Wick, five. Wick, six. Wick, seven. Those are me. And the other one\'s...'),
  n('(He stops.)'),
  w('It isn\'t a street.'),
  w('Penny Row. It\'s not the STREET. It\'s HER. She\'s Penny Row. I\'m Wick Row. She nailed it up so I\'d know which door.'),
  { ...n('(Something in the kitchen starts to whistle. It is only the pan. But it knows the tune.)'), snd: 'whistle' },
  b('She whistled when she cooked. Badly.'),
  o('She CHEATED! Through the curtain! With my own DECK!'),
  w('She did knives with me on that wall. She said, \'You go on, I\'ve got this end.\' She ALWAYS said that. She said it about the WASHING.'),
  o('...On the bridge.'),
  b('Yes.'),
  M => M.said.pocket ? [w('Hand. You can give it back now.'), n('(You take the nothing out of your pocket, and put it in his palm, and close his fingers round it.)'), w('I wasn\'t fading because of the elbow. I was fading because she was the one who remembered me, and I forgot HER.')] : [w('That\'s why I\'m going see-through, isn\'t it? She\'s the one who remembered me. And I forgot HER.'), b('That is the truth. I\'m sorry that it isn\'t kinder.')],
  { ask: [
    { say: 'Say her name again.', do: say('penny', 'again', like('wick', 2)), then: [w('Penny. PENNY! Penny Row! Pen!')] },
    { say: 'Hello, Penny.', do: say('penny', 'hello', like('wick', 2)), then: [n('(Nobody answers. But one of the chairs is pulled out a little, and you would swear that it wasn\'t.)'), w('She\'d say you\'ve got nice gloves.')] },
    { say: '(Sit down on the floor with him.)', do: say('penny', 'sit', like('wick'), like('bram')), then: [n('(You sit. Bram sits. Odile sits, and a shelf falls down.)')] },
  ] },
  { ...n('(It starts at the shoulder. It comes in the way that a drawing does: a line, another line, and then all at once a sleeve.)'), snd: 'heal' },
  w('I\'ve got... Guys. GUYS. ELBOW!'),
  o('ELBOW!'),
  b('That is a very fine elbow. I am not being kind.'),
  n('(He turns it over. He touches his thumb to every finger, twice, and then he takes hold of your hand with it, and there is something there to hold.)'),
  o('Then it is FOUR. Odile, Bram, Wick, and PENNY. I have been counting her every night. I just did not know who I was up to.'),
  w('And she got up. From the hospital. She put her boots on. So where\'d she GO?'),
  n('(Through the window that is a bit too high up, you can see the castle. All the lights are off but one.)'),
  { ask: [
    { say: 'We\'ll find her.', do: say('find', 'we', like('wick'), like('odile')), then: [w('We. Yeah. You\'re in it. You\'re in the WE.'), n('(Bram looks at you over his head, and does not say anything, quite loudly.)')] },
    { say: 'She\'s got this end.', do: say('find', 'end', like('wick', 2)), then: [w('Ha. ...HA! She has, hasn\'t she? She\'s STILL got it!')] },
    { say: 'There\'s something I have to tell you.', do: say('find', 'tell', like('bram', 2)), then: [w('Is it a good thing or a bad thing?'), b('It is a fire thing, Wick. We\'ll have it at the fire. All of us, sitting down.')] },
  ] },
  o('Then we eat something, we make a fire, and tomorrow we go and get her BACK!'),
];
export const INKED = {
  wick: [[w('I cooked! I did the potatoes last! They\'re only a LITTLE bit sad!')], [w('I tried being left-handed. For about a minute. I just wanted to use it for something.')], [w('She was thirteen. When she stopped getting taller. No, when they stopped DRAWING the lines. She\'d be... she\'d be so tall.')]],
  odile: [[o('The sea has ACCEPTED! We are to wrestle on Thursday!')], [o('Penny. Penny, Penny, Penny. I am saying it a great deal, so that it goes all the way in.')]],
  bram: [[b('I came here with news once, and told it to the sea. I told it again just now, to the right person. It is a different piece of news, when somebody hears it.')], [b('A fire tonight, I think. You remember what I said about the next one. My arms are tired, but I can carry it as far as that.')]],
  home: [[n('(The door is open. It looks as if it would like you to wipe your feet.)')]],
  heights: [[n('(PENNY 11. PENNY 12. PENNY 13. WICK 5. WICK 6. WICK 7.)'), n('(There is a fresh line, still wet: WICK. No number. He wasn\'t sure what to put.)')], [n('(Low down, where a very small person would have done it, it says in crayon: HAND, and an arrow pointing up as far as it can go.)')]],
  table: [[n('(Two bowls. One of them is still warm. There is a playing card up the sleeve of the other one, which is impressive, for a bowl.)')], [n('(It is the queen of hearts. Somebody has written THIS END on it.)')]],
};
export const PENNYCHAT = [
  ['odile', 'I shall name that wave Gerald!', 'bram', 'He has gone, Odile.'],
  ['wick', 'That gull\'s only got two frames.', 'bram', 'He makes them count.'],
  ['bram', 'Mind the edge. It is only paper.', 'odile', 'So am I, on ONE side!'],
  ['wick', 'It smells like crayons.', 'odile', 'Do NOT eat them!'],
  ['odile', 'What color shall the sky be?', 'wick', 'Loud.'],
];
export const PENNYNAMES = { home: 'The pink house', sign: 'A street sign', scope: 'A telescope', anchor: 'An anchor', easel: 'An easel', shop: 'A shop that was cut', backs: 'The back of a house', heights: 'Marks on the wall', table: 'A table for two' };
export const PENNYTIPS = F => F.last ? [
  'The wave drowns whoever is in the open. Stand behind something solid and you stay dry.',
  'The ink lands on the three rings, one after another. Turn it, and all three move.',
  'Last turn happens again, in pencil. What it did to you last time, it is about to do twice.',
] : [
  'The pencil lines are last turn, happening again. You can\'t move those, so move out of them.',
  'Your own last turn comes round again too. Leave an enemy standing where it is about to land.',
  'Scissors cut everything between the blades, unless they hit something hard. Then it hurts THEM.',
];
export const PENNYBARKS = {
  row_crash: [['bram', 'Never cut toward yourself.', 'wick', 'It bit the POST!'], ['odile', 'Paper beats SCISSORS!', 'bram', 'It does not.']],
  snip: [['odile', 'It cut my CAPE!', 'bram', 'It has improved it.'], ['wick', 'Those are NOT safety ones!', 'odile', 'Do not RUN with it!']],
  wave: [['wick', 'It\'s a WAVE! It\'s a pencil WAVE!', 'bram', 'Hold your breath.'], ['odile', 'I ACCEPT your challenge!', 'wick', 'It\'s the SEA!']],
  blot: [['bram', 'That will not come out.', 'odile', 'I look DISTINGUISHED!'], ['wick', 'It\'s raining INK!', 'bram', 'Mind the page.']],
  heave: [['odile', 'Come HERE and be HIT!', 'wick', 'It worked!'], ['odile', 'AHOY!', 'bram', 'We are on land.']],
  paint: [['bram', 'There. A wall.', 'wick', 'Do a DOOR next!'], ['bram', 'I was always told not to.', 'odile', 'Draw on EVERYTHING!']],
  again: [['wick', 'That was ME! From BEFORE!', 'bram', 'You were very good.'], ['odile', 'I hit it YESTERDAY!', 'bram', 'You did indeed.'], ['bram', 'That was last turn.', 'wick', 'It\'s still HAPPENING?']],
  dry: [['wick', 'I\'m dry! I\'m totally dry!', 'odile', 'I am not!'], ['bram', 'Stand behind something.', 'wick', 'I stood behind YOU.']],
};
