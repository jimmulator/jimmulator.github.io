// Chapter two: everything said in Cold Hollow. Same shape as inn.js.
const o = text => ({ who: 'odile', text }), b = text => ({ who: 'bram', text }), w = text => ({ who: 'wick', text }), n = text => ({ who: '', text });
const like = (h, v = 1) => M => { M.trust[h] += v; }, say = (key, v, ...f) => M => { M.said[key] = v; f.forEach(g => g(M)); };

// On the way there, whoever you said you would visit first.
export const GO = [
  M => ({ bram: [b('The orchard is dark from here. I can\'t see the hospital lamps at all.'), b('Cold Hollow is lit, though. It\'s on the way. I am not relieved. I am only saying.')], wick: [w('Penny Row\'s gone dark. It was RIGHT there.'), w('It\'s fine. I waited this long. Let\'s do Odile\'s first, it\'s got a light on.')] })[M.next] || [o('Cold Hollow! Coats! Umbrellas! Hold them UPSIDE DOWN!')],
  n('(You walk back along the road. Behind you, somebody puts it away.)'),
];
export const ARRIVE = [
  w('Whoa. ...WHOA. Who left the sky open?'),
  o('This is where I took my oath! It had a ROOF!'),
  b('It had a river as well. Underneath.'),
  w('It\'s up THERE. It\'s raining UP. It\'s going up my NOSE!'),
  { ask: [
    { say: 'It\'s beautiful.', do: like('odile'), then: [o('It IS! It is broken all over, and it is beautiful! I have always felt that was possible!'), b('She is talking about herself.'), o('I am talking about the ROOF!')] },
    { say: 'What happened to the glass?', do: like('bram'), then: [b('Half of it never arrived. You can see where. Those are real stars.'), b('Real for here, I mean.')] },
    { say: '(Catch some rain.)', do: like('wick'), then: [n('(It lands in your palm, thinks about it, and falls up.)'), w('Do it again. Do it AGAIN.')] },
  ] },
  o('Go and look at everything, Hand! Then come and find me under the four windows. I want to show you mine.'),
];
export const COLD = {
  odile: [[
    o('I knelt right here. There was a candle on each side and a draft in the middle.'),
    o('\'I will hold the door until everyone is through it.\' That is the whole oath. I helped shorten it.'),
    { ask: [
      { say: 'Is everyone through it?', do: like('odile', 2), then: [o('...Nobody has ever asked me that. You are supposed to say, \'How noble!\''), o('I count us. Every night. Wick, Bram, the Hand. And I always get to three, and keep going.')] },
      { say: 'How noble.', do: like('odile'), then: [o('THANK you! It is mostly standing. I am extremely good at standing.')] },
      { say: 'That\'s a very short oath.', then: [o('The long one had a verse about taxes.')] },
    ] },
    M => M.said.river === 'right' ? o('And yes, that is the river I entered. It was lower down at the time.') : o('That is the river, up there. I was in it once. It was lower down at the time.'),
  ], [o('The four windows, Hand! Behind the altar! Mine has a very small sword. I have complained.')], [o('I am not nervous. I am standing in a nervous WAY.')]],
  bram: [[
    b('I light one for each of us, whenever we pass a church. It is a habit, not a belief.'),
    b('I always light four. Then I stand here like an old fool, trying to think who I am being kind to.'),
    { ask: [
      { say: 'Maybe it\'s for me.', do: like('bram'), then: [b('No. You are the fifth. I had not thought of that until just now.'), b('Hm. I shall need another candle.')] },
      { say: 'Do you remember anything?', do: like('bram', 2), then: [b('Somebody who whistled while they cooked. Badly. I mean both.'), b('It is not much to light a candle for. It is enough.')] },
      { say: 'It\'s a nice thing to do.', do: like('bram'), then: [b('It is a waste of a candle. But thank you.')] },
    ] },
  ], [b('Whatever is in that river has been looking at us since we came in. I have been looking back. It seemed polite.')], [b('Stained glass is only a story for people who cannot read. I wonder who this one was for.')]],
  wick: [[
    w('I threw a coin in the font, for a wish. It hasn\'t come down. It went UP.'),
    M => M.said.told === 'told' ? [w('My foot went through the step. Like, IN it. I\'m telling you \'cause you\'ll tell everybody anyway.')] : [w('My foot went through the step. Like, IN it. I\'m telling you \'cause you don\'t make the face.')],
    { ask: [
      { say: 'What did you wish for?', do: like('wick'), then: [w('Can\'t say! Then it doesn\'t... okay, it was my sister\'s name. I just want to know if it\'s a nice one.')] },
      { say: 'Hold on to my sleeve.', do: like('wick', 2), then: [n('(He does. You can feel it, a bit, like a hand in a dream.)'), w('Okay. Okay! We never have to talk about this.')] },
      { say: 'Which foot?', do: like('wick'), then: [w('The left one. Why, is there a good one?'), w('Ha. You looked. Made you look.')] },
    ] },
  ], [w('One of the windows hasn\'t got a face. I said hi to it. It felt rude not to.')], [w('If the river\'s up there, what are we in? Are WE the river?')]],
  font: [[{ ...n('(The water goes up in a thread as thin as a finger, all the way to the river.)'), snd: 'hush' }, n('(You look in. Your reflection is looking up, not at you.)')], [n('(It is still looking up. You look up too. Something enormous goes by.)')]],
  fourth: [[n('(The window with nobody in it throws this on the floor. A person, standing, with one arm up.)'), n('(You wave. The light on the floor had already started.)')], [n('(It is not waving hello. It is the other one.)')]],
  organ: [[{ ...n('(You press one key. The note comes out before you touch it.)'), snd: 'organ' }, n('(High up in the river, something answers. It is a little flat.)')], [{ ...n('(You play the only tune you know. It joins in on the low part.)'), snd: 'organ' }]],
  candle: [[n('(Six candles and one that has never been lit. The unlit one is red. It has your glove\'s thumbprint in the wax.)')], [n('(You hold your thumb up to it. This one fits.)')]],
  apse: [[n('(A note, pinned low down: ROOF: CUT. RIVER: CUT, BUT IT CAME BACK. RAIN GOES THE WRONG WAY. LEAVE IT, IT\'S LOVELY. - T.)'), n('(Under it, in the other hand: THEY LEFT ONE BEHIND ON THE BRIDGE. DO WE FIX THAT?)')], [n('(And under that, very small: SHIPS FRIDAY.)')]],
  edge: [[n('(The bridge stops here. The other half of it hangs from the river, upside down, with its lamps lit.)'), n('(Somebody is standing over there, on the underside, looking down at you. When you blink it is a lamp post.)')], [n('(You sit on the edge for a while. It is the best view in the world, and nobody ever finished it.)')]],
};
const give = (id, who, found, thanks) => [n(found), { ask: [
  { say: `Give it to ${who[0].toUpperCase() + who.slice(1)}.`, do: M => { M.own.push(id); M.gear[who].weapon = id; }, then: thanks },
  { say: 'Keep it for later.', do: M => { M.own.push(id); }, then: [n('(Into the pocket it goes. Look under Gear in the menu.)')] },
] }];
export const COLDGIFTS = {
  h_apse: ['umbrella', give('umbrella', 'odile', '(Whoever wrote it left their UMBRELLA. It pulls upward, like a dog that has seen a park.)', [o('I can FLY! Briefly! And then I can LAND! On PEOPLE!')])],
  h_candle: ['lens', give('lens', 'bram', '(One of the flames is not a flame. It is a piece of the window on a gold stick, and light goes straight through it. A WINDOW STAFF.)', [b('It goes through everybody, you say. Friends as well. I shall have to start caring where people stand.')])],
  h_edge: ['rod', give('rod', 'wick', '(They have left a FISHING ROD here. The line goes up.)', [w('I can catch STUFF! I can catch ODILE!'), o('You may TRY!')])],
};
// Under the four windows. After this the saints climb down.
export const OATH = [
  o('There! That is ME! Look how SMALL they made the sword!'),
  w('That\'s my scarf! Hey, I\'ve got a bit missing up there, too.'),
  b('They were kind about my nose.'),
  n('(The fourth window is all sky, with a hole in it the shape of a person. There are stars where they should be.)'),
  { ask: [
    { say: 'Who was that?', do: like('odile'), then: [o('That is... it is...'), o('I have a very large chest, and I have looked in all of it. They are not in there.')] },
    { say: 'Is that supposed to be me?', do: like('bram'), then: [b('No. You have never been IN the window. You have always been out there, where the light comes from.'), w('That\'s the nicest thing he\'s ever said to anybody.')] },
    { say: '(Look at the light on the floor.)', do: like('wick'), then: [n('(The light from the empty window is waving.)'), w('Nope. Nope nope nope nope.')] },
  ] },
  o('I should know this one. I should know this one BEST!'),
  { ...n('(All along the walls, the lead creaks. The saints are climbing down.)'), snd: 'glass' },
  b('Mind the light. It goes through people.'),
  o('Is it blasphemy if THEY start it? WEAPONS!'),
];
export const MENDED = [
  { ...n('(The glass goes home. Ten windows, all at once. The floor is every color there is.)'), snd: 'glass' },
  w('It ate the WINDOWS! It wasn\'t even evil! It was just HUNGRY!'),
  o('...Quiet a moment, boy.'),
  o('I remember it. It was raining upward. I was at the front of the bridge. And there was somebody at the BACK of it.'),
  o('They were laughing. They said, \'Go on! I\'ve got this end!\' So I went on.'),
  M => ({
    yes: [o('You told me you remembered this, Hand. You were there. Whose voice was it?'), { ask: [
      { say: 'I lied. I wasn\'t there.', do: say('cold', 'told', like('odile', 2)), then: [o('...I know. I think I have known since the soup.'), o('The other one never let me turn round. You keep turning me round. I like it better.')] },
      { say: 'I don\'t know. I\'m sorry.', do: say('cold', 'sorry', like('odile')), then: [o('Then there are two of us who do not know! That is nearly a crowd!')] },
      { say: 'Somebody who trusted you.', do: say('cold', 'kind', like('odile')), then: [o('Yes. That is exactly how it sounded.')] },
    ] }],
    no: [o('You said you did not remember, and I was cross for a whole minute. And I did not remember EITHER!'), { ask: [
      { say: 'You remember now.', do: say('cold', 'now', like('odile', 2)), then: [o('I do. It hurts! It is WONDERFUL! Do not tell Bram I said it hurts.'), b('I am standing right here.')] },
      { say: 'What did they look like?', do: say('cold', 'look', like('odile')), then: [o('I cannot say. I had my back to them. I was being BRAVE.')] },
    ] }],
    tell: [o('You asked me what was behind me. Nobody had ever asked me that. So tonight I looked.'), { ask: [
      { say: 'And what was there?', do: say('cold', 'ask', like('odile', 2)), then: [o('A friend. With one arm up. I thought they were waving me ON.')] },
      { say: 'Take your time.', do: say('cold', 'time', like('odile')), then: [o('I have taken twenty-seven years of it!'), o('...One more minute, then.')] },
    ] }],
  }[M.said.bridge || 'tell']),
  o('The Hand on my shoulder said forward. When I got to the end, I turned round and there were three of us. And I counted, and I thought: yes, three. That sounds right.'),
  o('All this time I have been afraid of being left behind.'),
  o('And I was the one who LEFT somebody.'),
  { ask: [
    { say: 'Then we go back for them.', do: say('fourth', 'back', like('odile', 2)), then: [o('YES! Say it louder! No, let ME!'), o('WE ARE COMING! WHOEVER YOU ARE!'), n('(It echoes. The echo comes back first.)')] },
    { say: 'You didn\'t know.', do: say('fourth', 'know', like('odile'), like('bram')), then: [o('No. But now I do, and I cannot go back to not. That is what knowing IS!'), b('She does that. She says something enormous, and then she wants lunch.'), o('I DO want lunch!')] },
    { say: '(Put a hand on her shoulder.)', do: say('fourth', 'shoulder', like('odile', 2), like('wick')), then: [n('(She does not say anything. For her, that is a very long speech.)'), o('...Turn me round, Hand. I should like to look.'), n('(You turn her round. Behind her there is only Bram, and Wick, and the rain going up.)'), o('Good. That is GOOD. Keep them there.')] },
  ] },
  b('That black glove, at the inn. I took it for an attack. I keep thinking about it.'),
  b('It did not move like somebody attacking. It moved like somebody trying to keep a lid on.'),
  w('Guys? GUYS. Look at the fourth window!'),
  n('(One pane has come back in it, down low. It is the color of a lantern somebody is holding up.)'),
  w('One bit loaded! ONE! So if we mend the other places...'),
  b('Don\'t say it, Wick.'),
  w('...then maybe EVERYBODY loads. I\'m only saying it. I\'m only saying it out loud.'),
];
export const AFTERWARD = {
  odile: [[o('I have started a new speech. \'Behind me stand my friends.\' And then I leave a gap. For the fourth.')], [o('Three hundred and one. I am doing them for somebody else today.')]],
  bram: [[b('I went back and lit the red one. It is yours, I think. It burns very straight.')], [b('The fish is up there with nothing in its stomach. I feel we owe it a loaf.')]],
  wick: [[w('I can feel my foot! Mostly! It\'s got pins and needles. I LOVE pins and needles.')], [w('The windows are all waving at each other. You can only see it if you don\'t look.')]],
  lights: [[n('(Odile, Bram, Wick, and somebody with one lit pane. It is warm when you hold your hand near it.)')]],
};
export const COLDCHAT = [
  ['wick', 'Hello-o-o!', 'odile', 'The echo came FIRST!'],
  ['odile', 'I can see my house!', 'bram', 'That is a star.'],
  ['bram', 'Mind the hole, Wick.', 'wick', 'Which hole?'],
  ['wick', 'Is the fish looking at us?', 'bram', 'It is looking at YOU.'],
  ['odile', 'My window has bad posture!', 'bram', 'It is a very good likeness.'],
];
export const COLDNAMES = { lights: 'The four windows', font: 'The font', fourth: 'A light on the floor', organ: 'The organ', candle: 'The candles', apse: 'A note', edge: 'The end of the bridge' };
export const COLDTIPS = F => F.last ? [
  'The fish comes down the lane between the red lines. Move them out of it, or swing the fish round.',
  'Put the pew or the glass in its lane and it runs straight into it. That costs it 2.',
  'It lies on the floor for a moment after it lands. Its back is hollow.',
] : [
  'A saint\'s light goes through everybody in the way. Turn the saint, and it goes through the others.',
  'Light bounces off the loose window, off Odile\'s Guard, and off anything else that shines.',
  'The choir\'s song shoves away everyone inside the ring, enemies too. Into the light, if you like.',
];
export const COLDBARKS = {
  ray: [['bram', 'It went right THROUGH me.', 'wick', 'What did it say?'], ['wick', 'It\'s so PRETTY! OW!', 'odile', 'Do not look at it!']],
  sing: [['odile', 'I know this one!', 'bram', 'Please do not join in.'], ['wick', 'They\'re LOUD!', 'odile', 'They are FLAT!']],
  crash: [['wick', 'It hit the FURNITURE!', 'bram', 'Pews. Finally useful.'], ['odile', 'SIT DOWN, fish!', 'wick', 'It DID!']],
  splash: [['wick', 'It\'s got WINDOWS in it!', 'bram', 'I can see that, Wick.'], ['odile', 'I remember YOU!', 'bram', 'It remembers you too.']],
  hook: [['wick', 'Got one!', 'bram', 'Kindly put it back.'], ['wick', 'It\'s a BIG one!', 'odile', 'REEL!']],
  land: [['odile', 'I have ARRIVED!', 'wick', 'On him!'], ['odile', 'WHEEEE!', 'bram', 'Dignity, Odile.']],
};
