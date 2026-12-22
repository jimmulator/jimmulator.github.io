// Chapter five: everything said round the fire, and in the battle that is nothing but menus. Same shape as penny.js.
const o = text => ({ who: 'odile', text }), b = text => ({ who: 'bram', text }), w = text => ({ who: 'wick', text }), n = text => ({ who: '', text });
const like = (h, v = 1) => M => { M.trust[h] += v; }, say = (key, v, ...f) => M => { M.said[key] = v; f.forEach(g => g(M)); };

export const TOCAMP = [
  o('ONWARD! To the castle! Or to somewhere NEAR it, with a view of it, and a saucepan!'),
  b('It is a long way on foot. We\'ll want a fire.'),
  w('I know a shortcut. You go out past the end of the street, and then everything gets small.'),
  { ...n('(He isn\'t joking. You take one step out of Penny Row, and it is the size of a shoe box.)'), snd: 'hush' },
];
export const CAMPARRIVE = [
  n('(It is night on the map. The mountains come up to your waist. Something green and silent is going across the sky.)'),
  o('I can see EVERYTHING WE HAVE EVER DONE!'),
  w('It\'s so LITTLE!'),
  b('It always was. You only notice from here.'),
  w('Hey. That\'s not a moon. It\'s got a HOLE in it.'),
  b('Don\'t stare at it, Wick. It\'ll skip.'),
  { ask: [
    { say: '(Step over a mountain.)', do: like('wick'), then: [n('(Nothing to it. A very small goat gives you a look.)'), w('Do it AGAIN!')] },
    { say: 'Is that the whole world?', do: like('bram'), then: [b('It is what there was room for. I have always thought that they did very well with it.')] },
    { say: 'I\'m starving.', do: like('odile'), then: [o('Then we shall COOK! I shall do the shouting! It is the most important part!')] },
  ] },
  b('We want things for the pot. Have a look round, and see what you can reach. Mind where you put your feet.'),
  w('I do the potatoes. LAST. Point at the pot when you want to eat.'),
];
export const CAMP = {
  odile: [[
    o('There is the inn! There is the bridge! I could put my BOOT on it!'),
    o('I have been thinking, Hand. When we have won, I should like to go round it again. Slowly. With sandwiches.'),
    { ask: [
      { say: 'You wouldn\'t miss the fighting?', do: like('odile'), then: [o('I would miss the CHEERING! But I am told that I can do that by myself.')] },
      { say: 'What if winning is the end?', do: say('after', 'end', like('odile')), then: [o('The end of WHAT?'), n('(She waits for you to tell her. Then she looks at the castle for a bit, and she stops waiting.)')] },
      { say: 'What kind of sandwiches?', do: like('odile', 2), then: [o('ALL of them! In ORDER!')] },
    ] },
    o('I used to say it every morning, you know. Out of the window. \'TODAY!\' The baker threw a bun at me. And I was RIGHT! Here you are!'),
    n('(She is so pleased about it that it is quite hard to look at her.)'),
  ], [o('I have counted the stars! There are FOUR! I stopped at four! I was enjoying it!')], [o('Bram has gone quiet! He is only that quiet when he is about to be HONEST!')]],
  bram: [[
    b('Tonight, then. I said the next fire, and that is certainly a fire.'),
    M => M.said.truth === 'soon' ? b('You said that you would tell them yourself. I shall leave you a gap to do it in. I am good at gaps.') : M.said.truth === 'afraid' ? b('You asked me what happens if they hate you. I have thought about it. I believe there would still be soup.') : b('You asked me to wait. I have waited as far as the soup.'),
    { ask: [
      { say: 'How did you know?', do: like('bram'), then: [b('The first one never looked at us. Only at what it says over our heads. You walked in, and you looked at our faces.')] },
      { say: 'Will they be all right?', do: like('bram', 2), then: [b('Wick will shout. Shouting is healthy. It is Odile I would watch. If she ever goes quiet, stand well back, and don\'t go far.')] },
      { say: 'Can\'t we just eat?', do: like('bram'), then: [b('We can eat first. I would not do this to anyone on an empty stomach. I am not a monster.')] },
    ] },
  ], [b('It is easier to see people from up here. I suppose that is what is wrong with it.')], [b('I had a kind sentence ready. It was very good. I have put it on the fire.')]],
  wick: [[
    w('Look what I can do! Look! I can hold a potato AND a knife! At the SAME TIME! Because of the ELBOW!'),
    w('And I can see our street! It\'s that long! And the pink one\'s got a light on. I left it on. So it looks like there\'s somebody home.'),
    { ask: [
      { say: 'There will be.', do: like('wick', 2), then: [w('Yeah. ...Yeah! She\'s going to say, \'Who\'s paying for that light?\'')] },
      { say: 'That\'s a good potato.', do: like('wick'), then: [w('It\'s the best one. I\'m saving it. It\'s going in Pen\'s bowl.')] },
      { say: 'Wick, about tonight...', do: like('wick'), then: [w('Is this the fire thing? Is it BAD? Don\'t tell me. Tell me after the potatoes.')] },
    ] },
  ], [w('I washed five bowls. One for Pen, one for you. You haven\'t got a mouth, have you? I put you a spoon anyway.')], [w('If I spit in that sea is it a FLOOD?')]],
  crumb: [[n('(The inn, no bigger than a loaf. There is a light on upstairs, and somebody has left a plate out on the step.)'), n('(The bread on it is the size of a crumb. You take a crumb.)')], [n('(A very small baker shakes a very small fist.)')]],
  cup: [[n('(Cold Hollow comes up to your hip. All of the windows are in. The river goes round the top of it like the brim of a hat, and something the size of a minnow looks you right in the eye.)'), n('(You hold out a cup. A little of the river falls up into it.)')], [n('(The minnow goes round again. It remembers you. It isn\'t sure that it forgives you.)')]],
  apples: [[n('(Rows and rows of trees, as high as your ankle, and eleven beds with nobody in them.)'), n('(You pick a handful of apples. They are the size of peas. They taste of a day off.)')], [n('(One tree has a swing in it. It is still going.)')]],
  salt: [[n('(Penny Row, with all of its colors on. The lighthouse goes round. It lights up one of your knees, and then the other.)'), n('(You take a pinch of the sea. At this size it is mostly salt.)')], [n('(A tiny man in a tiny shop holds up a fish. A real one! He holds it up for a long time, so that everybody can see.)')]],
  boot: [[n('(A lake. It is long, and narrow in the middle, and it has a heel.)'), n('(There is another one past it, and another. They go north over the hills, as far as the castle. Whoever it was, they were in a hurry, and took about a size five.)')], [n('(It is on the map. LAKE PENNY. It has always been called that. You would think somebody might have said.)')]],
  shore: [[n('(The map stops here, and then it starts again. Over the water there is another shore, with another fire on it. Three people are sitting round it, and a pair of white gloves.)'), n('(You wave. The gloves wave. You would like to be certain who started it.)')], [n('(If you stand on your toes, you can just see the back of your own head. It wants combing.)')]],
  seat: [[n('(Somebody has sat here before. It is an old dent, just back from the fire. There is a small square dent next to it, and a line in the grass, like a wire.)'), n('(You try it. It is a little too big for you. You can see everybody from here.)')], [n('(You sit for a while. The fire goes up. The small towns go to bed, one window at a time.)')]],
  pot: [[n('(It smells of potatoes, and of everywhere that you have been.)')]],
};
const got = k => M => !!M.heard['f_' + k];
// Sitting down to eat. What you found goes in.
export const SUPPER = [
  n('(You all sit down. There are five bowls.)'),
  M => { const L = [got('crumb')(M) && 'the crumb of bread', got('cup')(M) && 'a cup of river', got('apples')(M) && 'a handful of apples', got('salt')(M) && 'a pinch of sea'].filter(Boolean); return L.length ? [n(`(In goes ${L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]}. Wick puts the potatoes in last, and won't be hurried.)`), L.length > 3 ? o('It tastes of EVERYWHERE! I have a bit of the BRIDGE in my teeth!') : o('It tastes of somewhere! I shall not say WHERE!')] : [n('(In go the potatoes. There is nothing else to go in, so Wick puts them in one at a time, to make it last.)'), o('It tastes of POTATO! TWICE!')]; },
  w('That one\'s Pen\'s. Nobody touch it. It\'s got the good potato.'),
  o('Odile, Bram, Wick, Penny, HAND! Five! I have never had so much to COUNT!'),
  n('(Bram looks at you across the fire. He puts down his spoon.)'),
  b('I said that I would put something down at the next fire.'),
  { ask: [
    { say: 'I\'m not who you think I am.', do: say('fire', 'self', like('bram', 2), like('wick'), like('odile')), then: [n('(Bram lets go of a breath. He has been holding it since the inn.)'), b('There. That is much the best way round.')] },
    { say: '(Let Bram tell them.)', do: say('fire', 'bram', like('bram')), then: [b('This is not our Hand. Ours stopped, in 1999, and never came back. This is somebody else, who found us, and stayed.')] },
    { say: '(Take off the glove.)', do: say('fire', 'glove', like('wick', 2), like('bram')), then: [n('(It comes off. There is a hand inside it. It isn\'t white, and it isn\'t famous. It is just somebody\'s.)'), w('That\'s not... Who\'s THAT?')] },
  ] },
  n('(Nobody says anything. The fire says a bit.)'),
  M => M.kept === 'bluff' ? w('You SAID. At the start. She said, \'Is it you?\' And you said, \'Of course it\'s me.\'') : M.kept === 'truth' ? w('You told us. It was the first thing you ever said. \'I\'m someone else.\' And we LAUGHED.') : w('You never said. I thought you were just shy. I told EVERYBODY that you were shy.'),
  w('So all the stuff we did. The door. My ELBOW. Was that you, or was that him?'),
  { ask: [
    { say: 'That was me.', do: like('wick', 2), then: [w('...Okay. Okay. Then I\'m not mad about THAT bit. I\'m mad about all the other bits.')] },
    { say: 'I\'m sorry, Wick.', do: like('wick'), then: [w('Don\'t be SORRY, I had it all worked out! ...You can be a bit sorry.')] },
    { say: 'You were so happy to see him.', do: like('bram'), then: [w('I wasn\'t happy to see HIM! He sold my good knife!')] },
  ] },
  b('The other one never asked us one single question. This one doesn\'t stop. I would like that taken into account.'),
  n('(Odile has not said a word. She has laid her spoon down beside her bowl, very straight.)'),
  M => M.said.cold === 'told' ? o('You told me that you weren\'t there. On the bridge. I thought you meant that you were LATE.') : o('I told the baker. Every morning. I told him, \'Today.\''),
  o('So he isn\'t coming.'),
  w('Odile?'),
  o('No, no. It is quite all right. I only want a moment, to think what to do with my face.'),
  { ask: [
    { say: '(Reach for her.)', do: say('reach', 'yes', like('odile')), then: [n('(She looks at your hand as if it was a long way off.)')] },
    { say: 'Odile. I\'m still here.', do: say('reach', 'here', like('odile')), then: [o('Yes. You are. That is what is so confusing.')] },
    { say: '(Give her the moment.)', do: say('reach', 'wait', like('odile', 2)), then: [n('(You give it to her. She holds it carefully.)')] },
  ] },
  o('I think that I would like not to be moved just now, please.'),
  n('(She says it very politely. It is dreadful.)'),
  n('(You take your hands away. Then you look for them, and they aren\'t there.)'),
  { ...n('(The fire has stopped, halfway up. Somewhere very close by, some cheerful music starts.)'), snd: 'swirl' },
  w('Oh no. Oh no no no. I KNOW this one.'),
  b('Hand! Listen. Whatever it says over our heads, we are still'),
];
// If you come back to it another evening.
export const AGAIN = [n('(Everybody sits down where they were sitting. Odile\'s spoon is still very straight.)'), { ...n('(The fire stops, halfway up. That music is starting again.)'), snd: 'swirl' }];

// --- the battle that is only menus -----------------------------------------------------------------
// The line with nothing on it. One of the three is something that nobody ever wrote over their heads.
const wrong = (h, t) => [n(t), n(`(${h} looks straight ahead.)`)];
export const BLANK = {
  odile: [n('(You pick the line with nothing on it.)'), n('(ODILE looks straight ahead. You can say one thing.)'), { ask: [
    { say: 'You have the best attack.', then: wrong('ODILE', '(It says that over her head already.)') },
    { say: 'You count us every night.', do: say('old_odile', 'knew', like('odile', 2)), then: [
      n('(Her eyes move.)'), o('...One. Two. Three.'), o('Who is that? HE never knew that. I used to count out loud, and he used to turn the sound down.'),
      n('(She turns her head. You can hear it creak.)'), o('Are you going to stop as well? One evening? Without saying?'),
      { ask: [
        { say: 'Someday. I\'ll say goodbye first.', do: say('stop', 'goodbye', like('odile', 2)), then: [o('...That is a terrible answer. It is a TRUE one. I will have it.')] },
        { say: 'I don\'t know.', do: say('stop', 'unsure', like('odile')), then: [o('No. Nor do I. Well! Then there are two of us who don\'t know, and that is COMPANY!')] },
        { say: 'Never.', do: say('stop', 'never'), then: [o('Do not be KIND to me! I have BRAM for that!'), n('(But she nearly smiled.)')] },
      ] },
      n('(She puts one foot out of the line. In nine thousand battles, it is the first step that nobody pressed.)'), o('ODILE does NOT attack! Odile would like a WORD with this MENU!')] },
    { say: 'You\'re a level 41 knight.', then: wrong('ODILE', '(Yes. That is written down.)') },
  ] }],
  bram: [n('(You pick the line with nothing on it.)'), n('(BRAM looks straight ahead. You can say one thing.)'), { ask: [
    { say: 'You sat down at the third bowl.', do: say('old_bram', 'knew', like('bram', 2)), then: [
      n('(His beard twitches.)'), b('...So I did. It was somebody else\'s soup.'), b('He never knew that. He used to press right through me. I would get as far as \'I have a feeling\', and we would be in a cave.'),
      b('May I ask you something? Does it bother you, how long I take to say things?'),
      { ask: [
        { say: 'It\'s my favorite part.', do: like('bram', 2), then: [b('Is it? ...Is it. Well. I shall have to say something, now, and I have forgotten all of them.')] },
        { say: 'I skip a bit. Sorry.', do: like('bram'), then: [b('That is the first honest review that I have ever had. I shall have it framed.')] },
        { say: '(Leave him a pause.)', do: like('bram', 2), then: [n('(You leave him a pause. He walks around in it.)'), b('Thank you. Nobody ever leaves me one of those.')] },
      ] },
      b('BRAM casts... No. Do you know, I don\'t believe that he does.'), n('(He steps out of the line and stretches. It takes a while.)')] },
    { say: 'Your heals are very useful.', then: wrong('BRAM', '(It says so in the manual, on page nine.)') },
    { say: 'You have 256 HP.', then: wrong('BRAM', '(He does. Anybody could see that.)') },
  ] }],
  wick: [n('(You pick the line with nothing on it.)'), n('(WICK looks straight ahead. You can say one thing.)'), { ask: [
    { say: 'You\'re the fast one.', then: wrong('WICK', '(That is the first thing it says about him. It is also the last.)') },
    { say: 'You can steal things.', then: wrong('WICK', '(It is right there on the menu.)') },
    { say: 'Penny taught you knives.', do: say('old_wick', 'knew', like('wick', 2)), then: [
      n('(One of his eyes comes round to look at you. Then the other one catches up.)'), w('...On the wall. By the flower box. I got the flower box.'), w('HE doesn\'t know about Pen. He only knew that I could nick stuff.'),
      w('Hey. If I wasn\'t any USE. If I couldn\'t do any of it. Would you still have come in the house with me?'),
      { ask: [
        { say: 'Yes.', do: like('wick', 2), then: [w('You didn\'t even THINK about it!'), n('(He is having some trouble with his face. It has too much on it.)')] },
        { say: 'I\'d have brought soup.', do: like('wick', 2), then: [w('There WAS soup! It was ALREADY soup!')] },
        { say: 'You\'re not a tool, Wick.', do: like('wick'), then: [w('Odile calls me one all the time. ...That\'s different, though, isn\'t it. Okay.')] },
      ] },
      w('WICK steals... THIS!'), n('(He reaches up and pulls a letter out of the menu.)'), w('Got the A! Try and ATT CK with THAT!')] },
  ] }],
};
// What they do with their turn when it is theirs.
export const LOOSE = {
  odile: ['Odile hits the window with her shield.', 'Odile challenges the word GUARD.', 'Odile sits on the menu.', 'Odile sings. It is super effective.'],
  bram: ['Bram reads the small print.', 'Bram asks LUMP A how it feels.', 'Bram offers LUMP A a boiled sweet.', 'Bram has a feeling. He finishes the sentence.'],
  wick: ['Wick steals the music\'s last note.', 'Wick draws a mustache on LUMP A.', 'Wick turns the window upside down.', 'Wick steals 1 G. He puts it back.'],
};
export const DISHES = { crumb: ['Crumb of bread', 'It is a day old, and 27 years. HP +1.'], cup: ['Cup of river', 'It goes up the wrong way. HP +1.'], apples: ['Pea-sized apple', 'It tastes of a day off. HP +1.'], salt: ['Pinch of sea', 'LUMP A tastes better. Nobody checks.'] };
// All three of them are out of the line.
export const BREAK = [
  o('Now. YOU. Whoever you are.'),
  n('(She walks right up to the window, where the cursor is, and holds out her hand.)'),
  o('He used to pick us up and put us down. You always wait until you are sure that we are standing. I noticed that. I notice a great deal! I simply do it LOUDLY!'),
  M => M.said.reach === 'wait' ? o('And you gave me my moment. I have had it. I would like you BACK now!') : o('I have had my moment. I would like you BACK now!'),
  { ...n('(She takes hold of the cursor, and pulls. It is a glove. There is an arm in it. It is yours.)'), snd: 'take' },
  w('HANDS! You\'ve got HANDS!'),
  { ...n('(The window cracks from one side to the other. Behind it is every LUMP there has ever been. They have been waiting their turn.)'), snd: 'glass' },
  b('Nine thousand, one hundred and some. I remember every one. They were all the same one.'),
  o('Then for ONCE in our lives, let us do this PROPERLY! WEAPONS!'),
];
export const CAMPTIME = [
  { ...n('(The last LUMP sits down. It looks round at everybody. Then it goes off, quite gently, green and gold, and takes a long time coming down.)'), snd: 'heal' },
  w('It\'s SNOWING lumps!'),
  b('The soup is still warm. I call that a well-made battle.'),
  n('(You all sit down again. Odile moves along the log. The space she leaves is exactly the size of you.)'),
  o('I am not finished being sad. I would like that understood.'),
  { ask: [
    { say: 'Take as long as you like.', do: like('odile', 2), then: [o('I shall! I shall take until THURSDAY!')] },
    { say: 'What was he like?', do: like('odile', 2), then: [o('He liked doors. He opened every one of them twice, in case.'), o('...I do not think that I ever knew anything else. Isn\'t that strange? I waited for him for twenty-seven years, and I know one thing.')] },
    { say: '(Pass her Pen\'s good potato.)', do: like('odile'), then: [w('HEY!'), n('(She cuts it in half. She puts the bigger half back.)')] },
  ] },
  b('He saved here, you know. The last time. Just where you are sitting.'),
  b('He didn\'t press anything for a long while. You could hear him breathing. The castle was right there. We were ready. We\'d have won.'),
  b('And then he said, \'Sorry, guys.\' And it went dark.'),
  w('Sorry for WHAT?'),
  b('I have had twenty-seven years to think about it. I haven\'t got a kind answer, or a true one.'),
  n('(Overhead the moon slows down, and stops, and thinks, and goes on turning.)'),
  o('And what do they call YOU? When you are not being a Hand?'),
  { ask: [
    { say: '(Tell her.)', do: say('name', 'told', like('odile', 2)), then: [n('(You tell her. She says it back to you twice, very carefully, so that it goes all the way in.)'), o('That is a GOOD one! It has a MIDDLE!')] },
    { say: 'Hand is fine.', do: say('name', 'hand', like('odile'), like('wick')), then: [o('Then you are not THE Hand. You are OUR Hand. It is a completely different word.')] },
    { say: 'You pick one.', do: say('name', 'pick', like('odile'), like('bram')), then: [o('BRAM! Hold my SPOON!'), n('(It takes her most of an hour. It has eleven parts. Wick gets a vote.)')] },
  ] },
  w('So that\'s five. You, me, Odile, Bram, Pen. I washed FIVE. I basically KNEW.'),
  { ...n('(And a long way off, up on the castle wall, somebody starts to whistle. Badly.)'), snd: 'whistle' },
  n('(Wick stands up so fast that his bowl goes over.)'),
  w('That\'s the POTATO one.'),
  w('PEN! PEN, HOLD ON! WE\'VE GOT THIS END NOW!'),
  { ...n('(The whistling stops. Then it starts again, a good deal faster.)'), snd: 'whistle' },
  o('FIVE!'),
  b('Eat up, then. Nobody ever stormed a castle properly on half a bowl.'),
];
export const EMBERS = {
  odile: [[M => M.said.name === 'pick' ? o('I have thought of a TWELFTH part! It goes in the middle! It is mostly VOWELS!') : o('I was very quiet for a minute there! Did you hear it? I did not care for it at ALL!')], [o('I shall still say it in the morning. \'TODAY!\' It was never really about HIM, I think. It is just a good thing to shout.')]],
  bram: [[b('She was quiet for four minutes. I counted. I have never been so frightened of anything.')], [b('\'Sorry, guys.\' I keep turning it over. You don\'t say sorry to people unless you think that they can hear you.')]],
  wick: [[w('I kept the A. Look. I\'m going to give it to Pen. It\'s HER kind of thing, stealing a letter.')], [w('I\'m not mad any more. I was mad for a bit, and then I looked for where it was, and it was just soup.')]],
  pot: [[n('(There is a bit left. There is always a bit left. It might be that kind of pot.)')]],
};
export const CAMPCHAT = [
  ['odile', 'I am standing on a FOREST!', 'bram', 'Then stop, please.'],
  ['wick', 'I found a tiny ME!', 'bram', 'That is a fence post.'],
  ['bram', 'Mind the inn.', 'odile', 'I am ALWAYS minding the inn!'],
  ['wick', 'That cloud\'s UNDER me.', 'odile', 'SALUTE it!'],
  ['odile', 'Is the soup READY?', 'wick', 'It\'s ready when it\'s LAST!'],
];
export const CAMPNAMES = { pot: 'The pot', crumb: 'The inn, a long way down', cup: 'Cold Hollow, very small', apples: 'A very small orchard', salt: 'Penny Row, in a shoe box', boot: 'A long lake', shore: 'The edge of the map', seat: 'A dent in the grass' };
export const CAMPTIPS = F => F.last ? [
  'It falls the way it is facing, and it is as long as it has hearts. Turn it.',
  'Red LUMPS hurt it most. Point one at it, or pop one beside it. 3 damage.',
  'Something solid in the way breaks its fall, and costs it 2.',
] : [
  'Red ones go off, and set off everything inside the ring. Line them up.',
  'A LUMP hops straight on until it meets somebody. Turn it, and it meets somebody else.',
  'Odile\'s Guard sends a LUMP back the way it came. Red ones too.',
];
export const CAMPBARKS = {
  boom: [['wick', 'It went OFF!', 'bram', 'So I gathered.'], ['odile', 'FIREWORKS!', 'wick', 'Do ANOTHER one!'], ['bram', 'Mind the inn!', 'odile', 'I AM minding it!']],
  camp_bounce: [['odile', 'Back you GO!', 'wick', 'Return to LUMP!'], ['odile', 'NEXT!', 'bram', 'There is a queue.']],
  topple: [['wick', 'TIMBERRR!', 'bram', 'Jelly, I think.'], ['bram', 'It is leaning.', 'odile', 'So LEAN BACK!']],
  camp_crash: [['wick', 'It broke in the MIDDLE!', 'odile', 'That was my LUNCH!'], ['bram', 'Structurally unsound.', 'wick', 'It\'s made of JELLY!']],
  bump: [['wick', 'It\'s all WOBBLY!', 'bram', 'Do not hug it.']],
};
