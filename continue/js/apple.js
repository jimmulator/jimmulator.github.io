// Chapter three: everything said in the orchard hospital. Same shape as inn.js and cold.js.
const o = text => ({ who: 'odile', text }), b = text => ({ who: 'bram', text }), w = text => ({ who: 'wick', text }), n = text => ({ who: '', text });
const like = (h, v = 1) => M => { M.trust[h] += v; }, say = (key, v, ...f) => M => { M.said[key] = v; f.forEach(g => g(M)); };

export const TOORCHARD = [
  w('Hey! There\'s a light on in the orchard! There\'s, like, NINE lights on!'),
  b('...So there are.'),
  M => M.next === 'bram' ? b('You did say the orchard first, back at the inn. I had hoped you\'d forgotten. That is a compliment.') : b('I suppose it is my turn. I had hoped to be very old before it was. Older.'),
  o('Best foot forward, Bram! The other one too!'),
];
export const ORCHARDARRIVE = [
  { ...n('(It smells of clean sheets and apples. A petal gets up off the floor, shakes itself, and goes back to its tree.)'), snd: 'hush' },
  w('It\'s spring! No, it\'s... that bit\'s snow. Why\'s it ALL of them?'),
  b('It gets as far as apple time, and then it goes back and starts again. It has been doing that for a while.'),
  o('Where are the WALLS?'),
  b('We took them down. People got better faster when they could see the trees. That is the only true thing I ever found out about medicine.'),
  { ask: [
    { say: 'It\'s a lovely place, Bram.', do: like('bram'), then: [b('It is. I did all of my worst work here.')] },
    { say: 'Who are all these people?', do: like('bram'), then: [b('Mine. I told every one of them they\'d be home by apple time. They are very patient. That is where the word comes from.')] },
    { say: '(Catch a petal on its way up.)', do: like('wick'), then: [n('(It sits in your glove for a moment, being polite, and then it has to go.)'), w('You\'re making it LATE!')] },
  ] },
  b('Have a look round. Quietly. Some of them walk in their sleep, and it is best not to wake them.'),
  o('I am ALWAYS quiet!'), n('(In eleven beds, eleven people turn over.)'),
];
export const APPLE = {
  bram: [[
    b('This is where I learned to lie kindly. You start with the small ones. \'This won\'t hurt.\' \'I\'ve seen worse.\''),
    b('Then somebody asks if they\'ll see the apples come in, and you look at them, and you say, \'Of course you will.\''),
    { ask: [
      { say: 'Did it help them?', do: like('bram', 2), then: [b('Yes. That is the trouble with it. If it had not helped I could have stopped.')] },
      { say: 'Did you believe it?', do: like('bram'), then: [b('No. But I said it so well that they did, and then there were two of us in the room, and one of us was happy.')] },
      { say: 'You could have told them.', then: [b('I could. I had the sentence ready. I carried it round this ward for a whole year.')] },
    ] },
    b('When you are ready, ring the bell on the counter. Somebody will come. I would sooner it was not yet.'),
  ], [b('That is Nana Pell. She dreams about a bus. It is always just about to arrive.')], [b('Mind the peel. I started it. I said I would sit with somebody until I\'d got it all off in one piece. It is still going.')]],
  odile: [[
    o('I have inspected the beds! The corners are PERFECT! I have never seen such corners! I nearly wept!'),
    o('I was here once, you know. For my elbow. Bram said that I was the worst patient he ever had. I have it in writing.'),
    { ask: [
      { say: 'Were you scared?', do: like('odile', 2), then: [o('OF AN ELBOW? ...Yes.'), o('He held up two fingers and told me to count them. All night. Just the two. It was the best counting I ever did.')] },
      { say: 'What was wrong with your elbow?', do: like('odile'), then: [o('It was on BACKWARD!')] },
      { say: 'Was anyone else here?', do: like('odile'), then: [o('In the next bed. We played cards through the curtain. They cheated! They were WONDERFUL!'), o('...I never asked what they were called.')] },
    ] },
  ], [o('Somebody short-sheeted this one! There are STANDARDS!')], [o('I have shushed four of them. They were asleep. It was a precaution.')]],
  wick: [[
    w('There\'s one the same size as me. Sam. He\'s got a bear. I\'m not saying anything about it, I\'m just saying he\'s got a BEAR.'),
    M => M.said.told === 'told' ? w('Bram looked at my arm when we came in. He did the voice. He said, \'It\'s coming along nicely.\'') : w('Bram looked at my arm when we came in. He knows, doesn\'t he? He did the VOICE. \'It\'s coming along nicely.\''),
    { ask: [
      { say: 'He was being kind.', do: like('bram'), then: [w('I know! That\'s what\'s SCARY! He\'s only that kind when it\'s bad!')] },
      { say: 'Do you want the truth?', do: say('pocket', 'kept', like('wick', 2)), then: [w('...Not today. But I want somebody to have it. Can you just HAVE it, for me? In your pocket?'), n('(You close your glove on nothing, and put the nothing in your pocket. He watches you do it.)'), w('Okay. Cool. Thanks.')] },
      { say: 'Let me see that arm.', do: like('wick'), then: [n('(He holds it up. You can see an apple tree through it.)'), w('It\'s a good view, though, right?')] },
    ] },
  ], [w('I had an apple off that tree. It went back. I\'ve still got the taste, but it\'s running out.')], [w('If I lie on a bed do I HAVE to be sick?')]],
  tray: [[n('(An apple, half undressed. The knife is still in the peel. The peel goes off the tray, down the leg, and away across the floor.)'), n('(It is all in one piece. It goes over the hill.)')], [n('(You turn the apple a little. A long way off, something large turns too.)')]],
  jars: [[n('(Hundreds of jars. The labels say GOOD NIGHT\'S SLEEP, NOTHING TO WORRY ABOUT, and OLDER THAN YOU LOOK.)'), n('(One is empty. Its label says THE TRUTH, and underneath, in Bram\'s writing: ORDER MORE.)')], [n('(NOTHING TO WORRY ABOUT is nearly finished.)')]],
  empty: [[n('(The only bed with nobody in it. The sheets are still warm. They have been warm since 1999.)'), n('(The chart says NAME: did not load. COMPLAINT: whistling. TOLD: home by apple time.)')], [n('(You put your hand flat on the pillow. It has the shape of a head in it, and the shape does not go away.)')]],
  swing: [[n('(A swing in the snow. It is going by itself, not very high, as though it was thinking about something else.)'), n('(There are footprints where somebody jumped off. They go a little way, and then up.)')], [n('(You give it a push. It says thank you, in the way that swings do.)')]],
  hedge: [[n('(The hedge has grown round something, and is not at all sure that it wants to let go.)')], [n('(It has flowered. It looks a bit embarrassed.)')]],
  bench: [[n('(You sit down. From up here you can see all four seasons at once, and every bed, and everybody in them breathing.)'), n('(On the back of the bench it says THIS BIT IS JUST FOR SITTING. DO NOT PUT ANYTHING HERE. - T.)')], [n('(You sit for a while. Nothing happens. It is a very good nothing.)')]],
};
const give = (id, who, found, thanks) => [n(found), { ask: [
  { say: `Give it to ${who[0].toUpperCase() + who.slice(1)}.`, do: M => { M.own.push(id); M.gear[who].armor = id; }, then: thanks },
  { say: 'Keep it for later.', do: M => { M.own.push(id); }, then: [n('(Into the pocket it goes. Look under Gear in the menu.)')] },
] }];
export const APPLEGIFTS = {
  o_hedge: ['bramble', give('bramble', 'odile', '(It is a coat. A BRAMBLE COAT, still growing. Anybody who ran into it would be sorry.)', [o('It HUGS! It hugs with TEETH! Everybody, run at me!'), w('Nobody\'s going to do that.'), o('Then I have already WON!')])],
  o_bench: ['blossom', give('blossom', 'bram', '(Somebody has left a coat folded over the end, all petals. A BLOSSOM COAT. You can put your hand straight through it.)', [b('The first thing that hits me each turn will simply miss, you say. I have wanted that in a coat for forty years.')])],
  o_empty: ['slippers', give('slippers', 'wick', '(Under the bed is a pair of SLEEPWALKING SLIPPERS. They face both ways.)', [w('They\'ve got BOBBLES!'), n('(He throws a knife to try them. Another one goes out behind him.)'), w('...They\'ve got ANOTHER ME in them!')])],
};
// Ringing the bell.
export const BELL = [
  { ...n('(You ring it once. It is a very small bell, and every tree in the orchard stops moving to listen.)'), snd: 'bell' },
  b('They will be kind. That is what you have to watch for.'),
  n('(They come between the trees with their arms already up. Somebody has drawn each of them a smile.)'),
  { ask: [
    { say: 'We\'re here to wake everyone.', do: like('odile'), then: [n('(\'Oh, we don\'t do that,\' says the smile. \'It isn\'t apple time.\')'), o('It is ALWAYS apple time!')] },
    { say: 'Let them go home.', do: like('bram'), then: [n('(\'But they\'re comfortable,\' says the smile. \'Doctor said.\')'), b('Doctor did say. Doctor is sorry.')] },
    { say: '(Hide the bell behind you.)', do: like('wick'), then: [w('SMOOTH.')] },
  ] },
  b('Now listen. Some turns here will run backward. Everything goes out of the back of whoever does it.'),
  b('And if one of my patients is in the way, move them. If they are hurt, I shall feel it. I always have.'),
  o('Then nobody touches the PAJAMAS! WEAPONS!'),
];
export const APPLETIME = [
  { ...n('(The last of the peel comes away in one piece. All over the orchard, very quietly, the apples come in.)'), snd: 'heal' },
  w('It\'s WARM! It\'s all the same season! There\'s so many APPLES!'),
  n('(In the beds, one after another, people open their eyes and ask what day it is.)'),
  o('Bram? Bram, they are asking for you.'),
  b('Yes. I know what they\'re going to ask.'),
  n('(He goes to the empty bed instead, and sits down on the end of it.)'),
  b('There were four of us. I\'ve remembered it. No. That is another kind one. I never forgot.'),
  o('...What?'),
  b('They came in from the bridge. They had held that end up until we were all across, Odile, and then some of it came down on them.'),
  b('I sat here and I peeled an apple, and I said, \'You\'ll be up by apple time.\' They said, \'Bram, you\'re a rotten liar.\' They were whistling.'),
  b('Then I walked back to the inn, and you two had already forgotten. You were laughing. You\'d laid three bowls.'),
  b('So I sat down at the third one.'),
  { ask: [
    { say: 'You should have told them.', do: say('bram', 'should', like('odile')), then: [b('Yes.'), n('(He does not add anything to it. It may be the shortest thing he has ever said.)')] },
    { say: 'You carried that alone.', do: say('bram', 'alone', like('bram', 2)), then: [b('It was not heavy at first. It was only the size of a word.')] },
    { say: 'What was their name?', do: say('bram', 'name', like('bram'), like('wick')), then: [b('I have told them it was my memory for so long that my memory has started to help. I have the tune. I haven\'t got the name.')] },
  ] },
  o('Twenty-seven years I have counted to three and kept going. And you WATCHED me.'),
  b('Every night.'),
  { ask: [
    { say: 'Odile, look at him.', do: say('forgive', 'look', like('odile'), like('bram')), then: [n('(She looks at him for a long time. Then she sits down on the bed, and the bed complains.)'), o('You held up two fingers. You stayed ALL NIGHT. I am very angry and you are my friend. I am going to be BOTH.')] },
    { say: 'Be as angry as you like.', do: say('forgive', 'angry', like('odile', 2)), then: [o('I SHALL! I am going to be angry until SUPPER!'), o('...And then you are going to sit next to me at it. In your own chair.')] },
    { say: '(Say nothing.)', do: say('forgive', 'quiet', like('bram')), then: [n('(Nobody says anything. An apple falls off a tree, all the way down. It is the first thing here to do that.)'), o('...Do not do it again.'), b('No.')] },
  ] },
  w('Um. Guys? If they were so hurt, how come the bed\'s EMPTY?'),
  n('(Nobody had thought of that.)'),
  w('The slippers were still under it. So they put their BOOTS on.'),
  n('(There is a dent in the grass past the last bed. Then another one. They go over the hill, toward the castle.)'),
  b('They got up. I told them a lie, and they got up and made it TRUE.'),
  b('Hand. One more thing, and then I shall go and tell eleven people what day it is.'),
  b('You know that I know you aren\'t the one who used to be out there. I\'ve kept that one kindly too. I would like to stop.'),
  { ask: [
    { say: 'I\'ll tell them myself. Soon.', do: say('truth', 'soon', like('bram', 2)), then: [b('Good. Don\'t rehearse it. I rehearsed mine for twenty-seven years, and it came out all in the wrong order.')] },
    { say: 'What if they hate me?', do: say('truth', 'afraid', like('bram', 2)), then: [b('Then you\'ll have been hated for who you are, which I am told is quite refreshing. They won\'t.')] },
    { say: 'Not yet. Please.', do: say('truth', 'wait', like('bram')), then: [b('Then I\'ll hold it a little longer. But I\'m putting it DOWN at the next fire we sit at. My arms are tired.')] },
  ] },
];
export const HARVEST = {
  bram: [[b('I told Nana Pell the truth. She patted my hand. She said, \'We knew, dear. You always went pink.\'')], [b('Eleven people are going home for apple time. None of them will be hurried. One was cross with me. It was marvelous.')]],
  odile: [[o('I am still angry! It is going very well! I have brought him an apple. I threw it.')], [o('FOUR! One, two, three, and one over the hill! I can finally STOP COUNTING!')]],
  wick: [[w('They got better by themselves. Whoever they are. With nobody helping. ...I\'m just thinking about it, that\'s all.')], [w('Sam said I could hold the bear. I said I was busy. I was not busy. I held the bear.')]],
  ring: [[{ ...n('(You ring it. Nobody comes. It is the best sound it has ever made.)'), snd: 'bell' }]],
};
export const APPLECHAT = [
  ['wick', 'That one\'s snoring in TUNE!', 'odile', 'In THREE!'],
  ['odile', 'Is this a hospital corner?', 'bram', 'That is a pillow, Odile.'],
  ['bram', 'Do not wake Mr. Oddy.', 'wick', 'He winked at me!'],
  ['wick', 'It\'s snowing on HALF of me.', 'bram', 'Which half is happier?'],
  ['odile', 'I shall whisper!', 'bram', 'You are not whispering.'],
];
export const APPLENAMES = { ring: 'The bell on the counter', tray: 'An apple, half peeled', jars: 'The dispensary', empty: 'An empty bed', swing: 'A swing', hedge: 'The hedge', bench: 'A bench' };
export const APPLETIPS = F => F.back ? [
  'This turn runs backward. Everything goes out of the back of whoever does it.',
  'Backward: they hit what is behind them. Their hollow backs are toward you, too.',
  'A backward turn. A shield still covers the front, so do not count on it.',
] : F.last ? [
  'The peel swings round from where it points. Turn it, and it starts somewhere else.',
  'Anything solid stops the peel, and that costs it 2. So does Odile\'s Guard, if she faces it.',
  'It hits everybody in the way, friend or foe. Patients too. Move them.',
] : [
  'Each Sister throws three needles in a fan. Turn her, and the whole fan turns.',
  'The bed carries off whoever it meets, as far as the first wall. Enemies too.',
  'Hurt a sleepwalker and Bram feels it. Slide them out of the way, or Mend them back to bed.',
];
export const APPLEBARKS = {
  orchard_crash: [['wick', 'It hit the FURNITURE!', 'bram', 'Visiting hours are over.'], ['odile', 'MIND the paint!', 'bram', 'It never does.']],
  wake: [['bram', 'Ah. That one was mine.', 'wick', 'Sorry, Sam!'], ['bram', 'Gently! They\'re asleep!', 'odile', 'I SAID gently!'], ['wick', 'That\'s a PATIENT!', 'bram', 'I noticed, Wick.']],
  scoop: [['odile', 'It has PICKED ME UP!', 'wick', 'Are you comfy?'], ['wick', 'It\'s going the wrong WAY!', 'bram', 'It is a bed. Lie down.']],
  sweep: [['wick', 'How long IS that apple?', 'bram', 'I only turned my back.'], ['bram', 'I started that peel.', 'odile', 'FINISH it!']],
  back: [['odile', 'I hit it with my BACK!', 'bram', 'We are going backward.'], ['wick', 'sdrawkcab gniog er\'eW', 'bram', 'Stop that.']],
  rest: [['bram', 'There. Back to bed.', 'wick', 'Night, Nana.'], ['bram', 'Sleep well. I mean it.', 'odile', 'He MEANS it!']],
  petals: [['bram', 'It went straight past me.', 'wick', 'You\'re made of FLOWERS.']],
  thorn: [['odile', 'HUG ME AGAIN!', 'wick', 'Don\'t!']],
};
