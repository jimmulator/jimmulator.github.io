// Chapter one: everything said inside the Inn at Last Light.
// A step is a line { who, text }, a question { ask: [{ say, do, then }] }, or a function of the save (M) that returns more steps.
// `do` changes the save: M.trust counts how far each hero trusts you, M.said remembers what you told whom, so they can compare notes.
const o = text => ({ who: 'odile', text }), b = text => ({ who: 'bram', text }), w = text => ({ who: 'wick', text }), n = text => ({ who: '', text }), k = text => ({ who: 'keeper', text });
const like = (h, v = 1) => M => { M.trust[h] += v; }, say = (key, v, ...f) => M => { M.said[key] = v; f.forEach(g => g(M)); };
export const TRUSTS = 2; // this much, and they let you move them for free

export const ARRIVE = [
  w('Table for four! Same table, same candle, same soup. Don\'t touch the spoon, it\'s holding the bowl up.'),
  o('Sit, Hand! That chair is yours. We always set four.'),
  b('We do. I have never once been able to tell anybody why.'),
  w('\'Cause there\'s four of us.'),
  b('Count, Wick.'),
  w('One. Two. Me. ...Huh.'),
  o('And the Hand makes four! There. Solved. EAT!'),
  { ask: [
    { say: 'Thank you for keeping my place.', do: say('chair', 'thanks', like('odile')), then: [o('Every night! Even when Bram said it was morbid!'), b('It was morbid. I still polished the spoon.')] },
    { say: 'I don\'t think that chair is mine.', do: say('chair', 'no', like('bram')), then: [o('Nonsense! It is exactly your size! It is... a chair. It is chair-sized.'), b('Let them say it, Odile.')] },
    { say: 'Is the soup safe?', do: say('chair', 'soup', like('wick')), then: [w('No! FINALLY, somebody asks!'), b('It is twenty-seven years old. It was also bad in 1999.'), o('It is HOT. That is two thirds of soup!')] },
  ] },
  o('Now! We march at dawn! Everybody do their before-dawn things!'),
  b('It has been sunset since the nineties, Odile.'),
  o('Then we have PLENTY of time!'),
];

export const TALK = {
  odile: [[
    o('Hand! Good, I need an audience. I am practicing my speech for the castle gates.'),
    o('\'Dark Lord! I am Odile of the Copper Guard! And behind me stand... behind me stand...\''),
    o('I always stop there. I turn around to check.'),
    { ask: [
      { say: 'Check for what?', do: like('odile'), then: [o('That everyone is still there! It is a tactical habit.'), o('I once gave a whole speech to a hill. They had gone to buy bread. It was a very good speech.')] },
      { say: 'We\'re behind you. Keep going.', do: like('odile', 2), then: [o('\'...Behind me stand my FRIENDS!\' HA! It has an ending! It never had an ending!'), o('Do not tell Bram I needed help with it. Tell him it was tactics.')] },
      { say: 'Maybe skip the speech.', do: like('odile', -1), then: [o('SKIP the... Wick talks for nine hours a day, and I may not have ONE speech?'), o('...Is it too long? You can tell me if it is too long.')] },
    ] },
    o('Do you still think about Cold Hollow, Hand? The bridge? The night it rained upward?'),
    { ask: [
      { say: 'Of course I remember.', do: say('bridge', 'yes', like('odile')), then: [o('I KNEW it! I held that bridge for an hour, and you never once let go of my shoulder.'), o('I think about that hand every day. This one! This very hand!')] },
      { say: 'No. I\'m sorry.', do: say('bridge', 'no'), then: [o('...No?'), o('Well! Then I shall remember it for both of us! I have a very large chest!'), o('It was a good night. You would have liked it.')] },
      { say: 'Tell me about it.', do: say('bridge', 'tell', like('odile')), then: [o('GLADLY! There was a bridge! It was cold! There was a hollow!'), o('And your hand was on my shoulder the whole time, so I could not look back. I have never asked you what was behind me.')] },
    ] },
  ], [
    o('Four hundred and ONE. I did another push-up while you were over there.'),
  ], [
    o('Do you like the cape? Wick says it is a curtain. It WAS a curtain. Now it is a cape. That is called courage.'),
  ]],
  bram: [[
    b('There you are. Hold that glove up to the light a moment.'),
    b('No ink on the thumb. No chewed seam. Hm.'),
    { ask: [
      { say: 'People change.', do: say('glove', 'change'), then: [b('They do. Not usually into different people.')] },
      { say: 'What gave me away?', do: say('glove', 'caught', like('bram', 2)), then: [b('You waited for Wick to finish his sentence. The other one always skipped his lines.'), b('I\'m old, not blind. Stand closer to the fire. It\'s the only thing in here that isn\'t painted.')] },
      { say: '(Hide the glove.)', do: say('glove', 'hide'), then: [b('Quite right. One doesn\'t ask a glove its age.')] },
    ] },
    b('Odile stood at that window every morning and said, \'Today.\' Ten thousand mornings, near enough.'),
    b('Do you know what I said? \'After breakfast, perhaps.\' I\'m a healer. It was all I had for it.'),
    b('So I won\'t ask who you are. I\'ll ask if you\'re staying.'),
    { ask: [
      { say: 'I\'m staying.', do: say('stay', 'yes', like('bram')), then: [b('Good. Say it to her, not to me. And be sure, because she\'ll have it carved on something.')] },
      { say: 'I don\'t know yet.', do: say('stay', 'maybe', like('bram', 2)), then: [b('Thank you. That\'s the first thing tonight I\'ve believed all the way through.')] },
      { say: 'Why does it matter?', do: say('stay', 'why', like('bram', -1)), then: [b('Because she\'s already washed your bowl.')] },
    ] },
  ], [
    M => M.said.elbow ? b('I keep an ointment for Wick. It does nothing whatever. He likes the smell, and he likes being asked.') : b('I do the healing. Odile does the shouting. Wick does the worrying, and thinks nobody has noticed.'),
  ], [
    b('Look up. No ceiling. You get used to it. It has never rained, and I have stopped asking why.'),
  ]],
  wick: [[
    w('Psst. Are they looking? Don\'t LOOK to see if they\'re looking!'),
    w('Okay. Don\'t freak out. Watch this.'),
    n('(He pokes a finger at his own shoulder. The finger goes in.)'),
    w('It started with the elbow. And I went, elbows, who needs \'em? Then this morning I couldn\'t find my sister\'s name.'),
    w('I know I\'ve got one. There\'s a gap where she goes.'),
    { ask: [
      { say: 'We\'ll get it back.', do: like('wick', 2), then: [w('Yeah? ...Yeah. You say stuff like you\'ve got a map.')] },
      { say: 'Do the others know?', do: like('wick'), then: [w('Bram thinks it\'s a rash. Odile punched it. To \'wake it up\'.')] },
      { say: 'Does it hurt?', do: like('wick', 2), then: [w('No. That\'s sort of the worst bit. You\'d think it\'d hurt.')] },
    ] },
    w('You can\'t tell them. Promise? Odile\'ll try and carry me, and Bram\'ll do the face.'),
    { ask: [
      { say: 'I promise.', do: say('elbow', 'promise', like('wick')), then: [w('Pinky swear! ...Other hand. That one hasn\'t got a pinky.')] },
      { say: 'They\'d want to know.', do: say('elbow', 'refuse', like('wick', -1)), then: [w('I KNOW they\'d want to know! That\'s why it\'s a SECRET!'), w('...Just give me till the next town. Okay? One town.')] },
      { say: 'What do I get for it?', do: say('elbow', 'deal', like('wick')), then: [w('Ooh. Respect. Okay, secret for a secret. Bram cries at the music box. Every time. Says it\'s the dust.'), w('We don\'t HAVE dust. Nobody painted any.')] },
    ] },
  ], [
    w('I stole your spoon. I put it back. I stole it again. I\'ve had a really long wait, okay?'),
  ], [
    M => M.said.sign === 'own' ? w('I read the guest book. I read everything. I won\'t say anything if you don\'t.') : w('Odile says I\'m the brave one. Bram says I\'m the loud one. I think it\'s the same one.'),
  ]],
  keeper: [[k('Welcome to Last Light. Rooms are free tonight.')], [k('Welcome to Last Light. Rooms are free tonight.')], [k('Welcome to Last Light. Rooms are free tonight. Please.')], [k('Welcome to Last Light. Rooms are free tonight.')]],
  chair: [[n('(Your chair. Somebody has polished it so often that the paint has worn away.)')], [n('(There is something scratched under the seat, very small.)'), n('(DON\'T FINISH IT.)')], [n('(It is only a chair.)')]],
  book: [[
    n('(The guest book. Three names, and a fourth that has been rubbed out until the page wore through.)'),
    { ask: [
      { say: '(Sign it \'The Hand\'.)', do: M => { M.said.sign = 'hand'; }, then: [n('(The ink dries at once. It looks as if it has always been there.)')] },
      { say: '(Sign your own name.)', do: M => { M.said.sign = 'own'; }, then: [n('(The page is quiet. Then, underneath, in no one\'s writing: THANK YOU.)')] },
      { say: '(Leave it.)', do: M => { M.said.sign = 'none'; }, then: [n('(You close the book. It has saved your place.)')] },
    ] },
  ], [n('(The guest book. Last stay: 41 hours, 17 minutes.)')]],
  door: [[o('NOT yet, Hand! Nobody marches before they have talked to everybody! That is how you lose people!')], [w('It\'s just the square out there. ...It IS just the square, right?')]],
  stair: [[n('(The stair goes up towards the sun. Some of the steps are missing, and nobody has painted the top.)'), b('Tomorrow. It will keep. Everything here keeps.')]],
  // Behind the walls. None of this was meant to be found.
  bell: [[{ ...n('(A bell, on a tower that hangs from nothing. You tap it with one finger.)'), snd: 'bell' }, n('(A long way off, something very large looks up.)')], [{ ...n('(You ring it again. Nothing looks up. It is already looking.)'), snd: 'bell' }]],
  bench: [[n('(A bench facing away from the sunset, so that whoever sat here could look at the inn.)'), n('(Scratched into the seat: MY FAVORITE BIT. NOBODY WILL EVER SEE IT. - T., NOVEMBER 1998)')], [n('(You sit for a moment. It is a good view of the inn.)')]],
  child: [[n('(The child from the square. You did not see them walk here.)'), n('(Flat, like all of them. But from this side they are smiling.)')], [n('(Still smiling.)')]],
  window: [[n('(One of the windows, flat on its back. There is a sunset painted in it. It is not the same sunset.)')]],
  portrait: [[n('(The portrait from the wall. A knight, a healer, a boy, and somebody pale.)'), n('(The fourth face has been painted over eleven times. The last one is a thumbprint.)')], [n('(You hold your thumb up to it. It does not fit.)')]],
};

// Once you have talked to all three, they talk to each other about it.
export const COMPARE = [
  o('Everyone! The Hand and I have been REMINISCING!'),
  M => ({
    yes: [o('They remember Cold Hollow! ALL of it!'), b('Do they. Then which one of us fell in the river, Hand?'), { ask: [
      { say: 'Wick did.', do: say('river', 'wrong', like('bram', -1)), then: [w('EXCUSE me? I mean... yeah, probably.'), b('Wick had not joined us yet.'), o('It was dark! It was raining upward! Anybody could mix them up!')] },
      { say: 'Odile did.', do: say('river', 'right', like('bram')), then: [o('I did not FALL. I entered it. Forcefully.'), b('Hm. A good guess.')] },
      { say: 'I made it up. I don\'t remember.', do: say('river', 'honest', like('bram'), like('odile')), then: [o('...Oh.'), b('That cost them something to say, Odile.'), o('Then we shall have a NEW bridge! And you will be in it from the BEGINNING!')] },
    ] }],
    no: [o('They have forgotten Cold Hollow. So tonight I tell it again! With the voices!'), w('Nooo. Not the voices.'), b('They told you the truth, and they get the voices for it. There\'s a lesson there.')],
    tell: [o('I told them about Cold Hollow, and they listened to ALL of it!'), w('Nobody has ever listened to all of it.'), b('Even the rain?'), o('ESPECIALLY the rain!')],
  }[M.said.bridge]),
  M => M.said.sign === 'own' ? [w('Hey, there\'s a new name in the guest book. Who\'s that?'), b('A guest, I expect. Eat your soup.')] : [],
  b('And what were you two whispering about, Wick?'),
  w('Nothing! Weather! Elbows!'),
  b('Elbows.'),
  { ask: [
    { say: 'Just elbows.', do: say('told', 'kept', like('wick')), then: [w('SEE? Elbows!'), b('Mm. I have an ointment for elbows.'), w('...I know you do.')] },
    { say: 'You should ask him.', do: say('told', 'hint', like('bram')), then: [w('Traitor. TRAITOR. It\'s fine! It\'s a rash!'), b('It has been a rash since 2004, Wick.')] },
    { say: 'Wick is disappearing.', do: M => { M.said.told = 'told'; M.trust.wick -= M.said.elbow === 'refuse' ? 1 : 3; M.trust.bram++; }, then: M => [M.said.elbow === 'refuse' ? w('...You did say you would.') : w('...You promised.'), o('Disappearing? What does that MEAN? Boy, what does that mean?'), b('We know, Wick. I\'ve known for years. I was waiting for you to want to tell me.'), o('I did NOT know! Nobody told ME!'), w('That\'s \'cause you punched it!')] },
  ] },
  { ...n('(Three knocks at the door.)'), snd: 'knock' },
  w('Are we expecting anybody?'),
  b('Not since 1999.'),
  o('VISITORS! Hand, you are closest! Get the door!'),
];
export const DOOR = [b('That isn\'t the square.'), w('Where\'d the square GO?'), o('Behind the enemies, boy! WEAPONS!')];

export const AFTER = [
  w('That was a HAND. Like yours, but BIG. And MEAN.'),
  o('There is only ONE Hand, boy! It is standing right there!'),
  b('...I have seen that glove before. I would rather not say where.'),
  n('(Where the walls were, there is a pink sea, and a stair of blank squares going up to the sun. It stops halfway.)'),
  o('The road to the castle! It was RIGHT THERE! I look at it every morning!'),
  b('Out of the window, Odile. The window is lying over there. It is painted.'),
  w('So we can\'t go forward.'),
  b('No. But back is still there. Three lights, a long way off. I think they\'re the places we remember best.'),
  o('Cold Hollow. My bridge!'),
  b('The hospital in the orchard. Where I learned to lie kindly.'),
  w('Penny Row. There\'s a door there, and I\'ve got the key, and I don\'t know whose house it is.'),
  o('The Hand decides! The Hand ALWAYS decides!'),
  b('Did they, Odile? Or did they press a button?'),
  { ask: [
    { say: 'Cold Hollow, with Odile.', do: M => { M.next = 'odile'; M.trust.odile++; }, then: [o('HA! Bring a coat! Bring an umbrella! Hold it UPSIDE DOWN!'), o('...You do not have to hold my shoulder this time. Unless you were going to.')] },
    { say: 'The orchard, with Bram.', do: M => { M.next = 'bram'; M.trust.bram++; }, then: [b('Mine? Oh. I had a whole argument ready for why it shouldn\'t be mine.'), w('He\'s doing the face! That\'s the FACE!')] },
    { say: 'Penny Row, with Wick.', do: M => { M.next = 'wick'; M.trust.wick++; }, then: [w('Really? Mine first? Nobody ever picks... okay. Okay! Cool. I\'m being cool about it.'), o('The boy is crying!'), w('It\'s DUST!')] },
  ] },
  M => M.said.told === 'told' ? [w('Hey. Hand. I\'m still kind of mad. But you\'re walking next to me, okay?')] : M.said.glove === 'caught' ? [b('A word, whoever you are. You did well tonight. The other one never once looked at the soup.')] : [o('Finish your soup, Hand! Tomorrow we go BACKWARD!')],
  n('(Four bowls on the table. One of them is empty now.)'),
];

// What they say to each other when you are not talking to them. Come close and you can hear it.
export const CHATTER = [
  ['odile', 'Wick! Arm wrestle me!', 'wick', 'With WHICH arm?'],
  ['wick', 'What\'s the soup today?', 'bram', 'Sunset.'],
  ['bram', 'You\'re humming again.', 'odile', 'That is my HEART!'],
  ['odile', 'When we win, I shall buy a goat!', 'bram', 'You say that as if it follows.'],
  ['wick', 'What happens after we win?', 'odile', '...More winning!'],
  ['wick', 'Bram, do the coin trick.', 'bram', 'You have my coin, Wick.'],
  ['bram', 'That chair is crooked.', 'odile', 'That chair is PERFECT.'],
  ['odile', 'I spy something orange!', 'wick', 'Is it the sky?'],
  ['wick', 'Is the keeper okay?', 'bram', 'Don\'t ask him that. He\'ll try.'],
];
// The square, once the fight is won and before you go in.
export const OUTSIDE = {
  odile: [[o('Did you see me? Tell me you saw me! Go and look around, I shall stand here and be seen!')], [o('That is the well where I learned to swim! It is a very short story!')]],
  bram: [[b('Take your time. Look behind things. The other one never did.')], [b('Twenty-seven years, and I have never found out who paints the bread.')]],
  wick: [[w('Hey, wanna know a secret? The houses don\'t have backs. I LIVE here and I only just noticed.')], [w('Don\'t look at that kid too long. No, wait. DO look at them. Don\'t STOP looking.')]],
  well: [[n('(You look down the well. The sky is down there too. It is earlier in the day.)')], [n('(Down there, it is nearly lunchtime.)')]],
  baker: [[n('(The baker has not moved. Her bread is painted, and it is still warm.)')], [n('(Warm. And it smells of paint.)')]],
  granny: [[n('(An old lady, painted on one side. Her eyes follow the sun, and the sun has never moved.)')], [n('(You could swear she was looking at the sun.)')]],
  child: [[n('(A child made of one board. The feet are a little scuffed.)')], [n('(The feet are more scuffed than they were.)')]],
  clock: [[{ ...n('(The tower clock. It ticks. It just never arrives.)'), snd: 'count' }]],
  pencil: [[n('(A note, pinned to the back of the inn: DOOR OPENS OUT. WINDOWS LATER. ASK T. ABOUT THE SOUP.)'), n('(Under it, in a different hand: WHO IS THE FOURTH ONE FOR?)')], [n('(Nobody ever answered it.)')]],
};
// Some of what you find can be worn or swung. Keys as in the save: sq_ for the square.
const give = (id, who, found, thanks) => [n(found), { ask: [
  { say: `Give it to ${who[0].toUpperCase() + who.slice(1)}.`, do: M => { M.own.push(id); M.gear[who][/^(bell|minute|ball)$/.test(id) ? 'weapon' : 'armor'] = id; }, then: thanks },
  { say: 'Keep it for later.', do: M => { M.own.push(id); }, then: [n('(You put it in your pocket. It fits. It should not. Look under Gear in the menu.)')] },
] }];
export const GIFTS = {
  sq_child: ['ball', give('ball', 'wick', '(They are holding something behind their back. A RUBBER BALL. It is round on every side. Nothing else here is.)', [w('It BOUNCES! Hand! It comes BACK!'), b('Oh no.')])],
  sq_clock: ['minute', give('minute', 'bram', '(Behind the clock face somebody left a spare MINUTE HAND. Time goes slowly around it.)', [b('I asked for more time in 1999. This is a little literal.')])],
  sq_pencil: ['magnet', give('magnet', 'odile', '(The note was held up by a MAGNET the size of a dinner plate. That is a lot of magnet for one note.)', [o('It pulls the arrows TO me? FINALLY! They always go for the boy!')])],
  bell: ['bell', give('bell', 'odile', '(The rope comes loose. The BELL drops into your hand, and weighs nothing.)', [o('I have always wanted to be LOUDER!'), b('I have not.')])],
  child: ['cloak', give('cloak', 'wick', '(There is a CLOAK round their shoulders, and it is not painted on. It is a day late. It hangs where it hung yesterday.)', [w('Whoa. I can see the back of my own head. Is that what my hair does?')])],
  window: ['robe', give('robe', 'bram', '(Under the glass are the pieces of the mirror. Somebody has sewn them onto a ROBE.)', [b('I look like a chandelier. ...I do not hate it.')])],
};
export const SQUARECHAT = [
  ['wick', 'How many push-ups?', 'odile', 'Four HUNDRED!'],
  ['odile', 'I can smell the soup!', 'bram', 'That is the paint, Odile.'],
  ['bram', 'The Hand is looking around.', 'wick', 'Is that allowed?'],
  ['wick', 'Was that kid always there?', 'bram', 'I would rather not count.'],
];
export const NAMES = { inside: 'Go in to supper', stair: 'The stair', bell: 'A bell', bench: 'A bench', child: 'The child', window: 'A window', portrait: 'The portrait', well: 'The well', baker: 'The baker', granny: 'An old lady', clock: 'The clock', pencil: 'A note', keeper: 'The innkeeper', chair: 'Your chair', book: 'The guest book', door: 'The door' };
export const INNTIPS = F => F.last ? [
  'The Other Hand comes down on whoever is under it. Slide them out, or slide an enemy in.',
  'You can only hit it while it is on the ground. Swords and sparks get there in time.',
  'It moves things before you get to look. Now you know how the enemies feel.',
] : [
  'A mirror gives back whatever hits its face. Take hold of it and turn it round.',
  F.free.size ? `${[...F.free].map(h => h[0].toUpperCase() + h.slice(1)).join(' and ').replace(/ and (?=.* and )/, ', ')} trust${F.free.size > 1 ? '' : 's'} you now. Moving ${F.free.size > 1 ? 'them' : 'someone who trusts you'} never costs a touch.` : 'Nobody trusts you enough yet to be moved for free. That can change.',
  'The empty chair and the keg stop anything. Slide them into the way.',
];
