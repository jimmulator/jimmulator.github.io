// Chapter six, the last: everything said at the top of the castle, and how it can end. Same shape as camp.js.
import { TRUSTS } from './inn.js';
const o = text => ({ who: 'odile', text }), b = text => ({ who: 'bram', text }), w = text => ({ who: 'wick', text }), p = text => ({ who: 'pen', text }), k = text => ({ who: 'king', text }), n = text => ({ who: '', text });
const like = (h, v = 1) => M => { M.trust[h] += v; }, say = (key, v, ...f) => M => { M.said[key] = v; f.forEach(g => g(M)); };

export const TOCASTLE = [
  o('TODAY!'), n('(She says it out of habit. Then she hears it.)'), o('...It IS, though. Isn\'t it?'),
  b('I have packed five of everything. I did not know what else to do with my hands.'),
  w('It\'s LOUDER up there. The whistling. Come ON!'),
  { ...n('(The map gets big again, all at once, the way your ears pop. You are standing on a piece of floor, in the sky, in the evening.)'), snd: 'hush' },
];
export const KARRIVE = [
  n('(It is warm. There is a great deal of sky, and a sun, very low, that has not gone down since 1999.)'),
  b('Look up. No, further.'),
  n('(Somebody is holding it. He is as big as a hill, and he has it in his two hands, over his head, like a man with a wardrobe on a staircase.)'),
  o('THAT is King Vesper? The LAST ONE? I thought that he would be more... that he would have less SUN.'),
  w('There\'s no stairs.'),
  { ...n('(You take a step toward the edge. A plank comes up out of nowhere, turns over twice, and fits itself in.)'), snd: 'set' },
  w('There\'s ONE stair!'),
  b('That is a floorboard from the inn. I know that squeak.'),
  o('They are coming because you are WALKING! Well, WALK! We shall be right in FRONT of you!'),
];
// At the top. Two people who have not seen each other since they were drawn.
export const REUNION = [
  n('(There is a door up here, standing on its own. There is a girl with her back against it. She has very big gloves on, and she is whistling, badly.)'),
  n('(She stops.)'),
  p('You\'re late. Tea was at six.'),
  w('PEN!'),
  { ...n('(He hits her at about knee height, at a run. She doesn\'t move at all. She has had twenty-seven years of practice.)'), snd: 'land' },
  p('Look at you! You\'ve got two ARMS! Who gave you that one?'),
  w('You did! I REMEMBERED you!'),
  p('Took you long enough, potato.'),
  M => M.said.name === 'told' ? o('Penny! This is our Hand! They have a NAME, with a MIDDLE!') : M.said.name === 'pick' ? o('Penny! This is our Hand! I have given them a name in ELEVEN PARTS! Sit down!') : o('Penny! This is our Hand! OUR one!'),
  p('You\'re who\'s been touching things. I felt it, up here. Every time you put something back straight, this door got a bit lighter.'),
  { ask: [
    { say: 'You\'ve held it all this time?', do: say('pen', 'held', like('wick')), then: [p('Somebody had to. I said I\'d got this end. Nobody said how LONG.')] },
    { say: 'What\'s behind it?', do: say('pen', 'what'), then: [p('Names. Hundreds of them, going up. I had a look, once. Ours were in it. I shut it again.')] },
    { say: 'Can I take a turn?', do: say('pen', 'turn', like('wick', 2)), then: [p('...Nobody\'s ever asked me that.'), n('(She thinks about it. Then she moves over, by exactly one person.)')] },
  ] },
  b('Then it is the end. The real one. Behind a door.'),
  p('It started coming through when he stopped playing. So his Highness grabbed the sun, and I grabbed the door. We\'ve been shouting across at each other ever since. He\'s all right. He does voices.'),
  k('Good evening.'),
  n('(It is like being spoken to by a hill that has been very well brought up.)'),
  k('I would get up. Have a look round, please, it is ever so nice. When you are ready, come to the door. I do not think that she can hold it much longer, and she would never say so.'),
];
export const KEEP = {
  odile: [[
    o('I have trained for this for twenty-seven years! I had a SPEECH! It has \'foul\' in it, and \'tyrant\'!'),
    o('And he said good evening. NICELY. What am I to do with the speech?'),
    { ask: [
      { say: 'Read it to the door.', do: like('odile', 2), then: [o('...Hand. That is the finest idea that anybody has ever had ABOUT a door!')] },
      { say: 'Tell him what you mean.', do: like('odile'), then: [o('That I was frightened of the wrong person? Hm! It is a much SHORTER speech.')] },
      { say: 'Are you scared?', do: like('odile'), then: [o('YES! ...Oh. That was easy. Why did I never say it? It is only a small word!')] },
    ] },
  ], [o('I said it, by the way. In my head. TODAY. It still works!')], [o('Four stars, Hand! I have counted them again! There are still FOUR!')]],
  bram: [[
    b('He is only tired. Do you see his elbows? I have looked at a great many people, and I have never seen anyone so in need of a chair.'),
    M => M.said.fire === 'glove' ? b('You took your glove off, at the fire. I have been thinking of it all day. I would like to shake that hand again, at the end, whatever sort of end it is.') : b('I have been thinking, since the fire. I kept a true thing to myself, to be kind. I don\'t believe that I shall do it again. It gave me a stomach.'),
    { ask: [
      { say: 'What do you want, Bram?', do: like('bram', 2), then: [n('(Nobody has ever asked him. He looks at it from both sides.)'), b('I would like to see what I am like in the morning.')] },
      { say: 'Can you heal him?', do: like('bram'), then: [b('Not of that. That is not a wound. That is a job.')] },
      { say: '(Say nothing for a bit.)', do: like('bram', 2), then: [b('Thank you. That was lovely.')] },
    ] },
  ], [b('It is a beautiful evening. I have thought so for ten thousand of them.')], [b('I have a feeling. I\'ll finish it later. I would like to have one left over.')]],
  wick: [[
    w('She\'s REAL. I keep checking. I poked her. She poked me BACK.'),
    w('Is it going to be over? Like, OVER over?'),
    { ask: [
      { say: 'Maybe. I\'ll be here.', do: like('wick', 2), then: [w('Okay. ...Okay. You could\'ve said no. He would\'ve said no.')] },
      { say: 'What would you like?', do: like('wick', 2), then: [w('To see what\'s past it. I\'m a THIEF. If there\'s a door I want to know what\'s in there.')] },
      { say: 'It\'s only a door.', do: like('wick'), then: [w('Yeah. And she\'s only my SISTER.'), n('(But he stands up a bit straighter.)')] },
    ] },
  ], [w('She says I\'ve grown. I\'ve NOT. I\'ve got more bits.')], [w('The king let me have his biscuit. It\'s the size of a DOOR.')]],
  pen: [[
    p('Mind out for that side, it kicks.'),
    p('You want to know what I\'ve been doing? I count the planks on the ceiling. There isn\'t a ceiling. So I\'ve been making them up. I\'m on nine thousand and one hundred.'),
    { ask: [
      { say: 'He left a light on for you.', do: say('light', 'told', like('wick')), then: [p('At home? Who\'s PAYING for that?'), n('(She has to look at the door for a moment.)'), p('Upstairs or down?')] },
      { say: 'Do you want to put it down?', do: say('light', 'down', like('wick')), then: [p('I want to put it down when it\'s DONE. That\'s different from being tired. I\'m that as well.')] },
      { say: 'Why the gloves?', do: like('wick'), then: [p('They were the last ones in the box. Somebody drew them for a giant, and then they cut the giant.')] },
    ] },
  ], [p('When it comes, let me have the middle. I\'m good in the middle.')], [p('I know that tune\'s flat. It\'s SUPPOSED to be flat. It\'s got a potato in it.')]],
  king: [[
    k('You found the stairs. I am so glad. I was afraid that they would only come for him.'),
    k('I ought to say that I am going to crush you. It is written down. Would you mind very much if I did not?'),
    { ask: [
      { say: 'Why did you do it?', do: say('king', 'why'), then: [k('When the sun goes down, the names go up, and then somebody presses the button, and there is nobody here. He knew that. He put us down so gently. I thought that I would give him a minute.'), k('It has been quite a long minute.')] },
      { say: 'Aren\'t you tired?', do: say('king', 'tired'), then: [k('Oh, dreadfully.'), n('(The whole sky goes down about an inch, and comes up again.)'), k('I beg your pardon.')] },
      { say: 'You\'re not the villain.', do: say('king', 'not'), then: [k('I had a cape made.'), k('But no. I don\'t think that there was one. I think that there was only a last page, and nobody who liked the look of it.')] },
    ] },
  ], [k('One gets a very good view of everybody. You have such small, busy backs.')], [k('I do the voices for her. She likes the Duke.')]],
  portrait: [[n('(A painting, four of them, standing in a row. A knight, a healer, a thief, and a girl with very big gloves.)'), n('(It was always four. Somebody finished this one, and then nobody hung it up where they could see it.)')], [n('(There is a space on the right-hand side, where the frame is wider than it needs to be. About one person.)')]],
  tea: [[n('(Tea, for somebody the size of a hill who has not had a hand free. It is stone cold. There is a skin on it that you could sign.)'), n('(You hold the cup up as high as you can. A shadow comes over, very carefully, and there is a sound like a bath emptying.)'), k('Oh. Oh, that is REVOLTING. Thank you. I have been looking at that for twenty-seven years.')], [k('No, no more. One was exactly right.')]],
  ledge: [[n('(The edge. You can sit here, and let your feet hang over the evening.)'), n('(Down in the clouds there are small lights: an inn, a bridge, an orchard, a street with one pink house. Somebody has left everything on.)'), n('(Nothing happens for a while. It is very good at it.)')], [n('(The sun is right there. You could put your hand up, and it would look as though you were helping.)')]],
  hat: [[n('(The king\'s hat. The outdoor one. There is a label in it: IF FOUND, I EXPECT I AM UNDER IT.)'), n('(It fits over all of you. It is dark in there, and it smells of dust and oranges.)')], [n('(You put it back a bit straighter.)')]],
  notes: [[n('(The makers\' notes, the last page. \'Ending: they win. Sun sets. Credits.\')'), n('(And underneath, in pen: \'Then what do they do on Monday? - T.\')'), n('(Nobody has written anything under that. There is a coffee ring, where somebody thought about it.)')], [n('(\'Then what do they do on Monday?\' It has been underlined since you last looked. It hasn\'t. It has.)')]],
  slot: [[n('(A slot in the stone, with a gray card in it, and a small green light. It is what all of this is written on. It is about as big as a biscuit.)'), n('(Somebody has put a sticker on it, a bit crooked. MINE, it says, in felt pen. Then that is crossed out, and it says: OURS.)')], [n('(The green light is steady. Please do not take out the card.)')]],
};
export const LASTDOOR = [
  M => M.said.pen === 'turn' ? p('Here. This is your bit. Put your hand flat, there.') : p('Right. Everybody get a hand to it.'),
  n('(All five of you lean on the door. It is humming. It is a big, slow, kind sort of tune, and it wants to come in very much.)'),
  b('It isn\'t angry, you know. It is only next.'),
  k('Miss Penny. I am so sorry. My left arm.'),
  { ...n('(The sun slips. It is only the width of a finger. But it is enough.)'), snd: 'quake' },
  p('It\'s GOING! Get BACK from it!'),
  { ...n('(The door comes open. What walks out is three letters tall.)'), snd: 'door' },
  o('E! N! I do not like where this is GOING!'),
  w('Hand! We know how you do it! We\'ve been WATCHING! We\'ll move stuff TOO!'),
];
const brave = M => ['odile', 'bram', 'wick'].every(h => M.trust[h] >= TRUSTS);
// It has stopped, about a hand's width away. It is waiting, very politely, to be told.
const CHOICES = M => [{ ask: [
  { say: 'Let the sun go down.', do: say('end', 'finish'), then: [k('Truly? ...Thank you. I did not like to ask.')] },
  { say: 'Not yet. Save here.', do: say('end', 'save'), then: [k('Again. Well. I have still got one good arm.'), p('Hang on. Has nobody ever thought of a SHELF?')] },
  ...(brave(M) ? [{ say: '(Hold out the controller.)', do: say('end', 'hands'), then: [n('(You take off your gloves. Both of them. Under them is the thing that you have been holding the whole time.)'), n('(You hold it out. Four people look at it as if it were a small, warm animal.)'), o('For US? To... to press?')] }] : []),
] }];
export const KINGTIME = [
  { ...n('(The last line stops where it is. The whole wall of names stands there, breathing, as if it had just thought of something.)'), snd: 'hush' },
  p('It\'s stopped pushing.'),
  b('It only ever wanted somebody to look at it, I think. Most people get up and leave.'),
  o('THERE we are! Look! ODILE, AS HERSELF! I am FIRST!'),
  w('It says MOST of me! That\'s so UNFAIR!'),
  k('It is a good last page. I ought to have read it. I was only ever holding up the wrong end.'),
  n('(They all look at you. It is not how they used to look at you. Nobody is waiting for you to press anything.)'),
  o('We have talked about it. We talked for ages, while you were picking up that log. And we should like to know what YOU think, and then we shall do it TOGETHER.'),
  CHOICES,
];
export const ASKAGAIN = [k('Would you like to see it go another way? I don\'t mind. It is still evening, somewhere.'), { ask: [
  { say: 'Yes. Another way.', do: say('again', true), then: [CHOICES] },
  { say: 'No. I like it like this.', then: [k('So do I. I think that I like all of them.')] },
] }];
// What goes up past the sunset.
export const SCROLL = ['CONTINUE?', '', 'ODILE', 'as herself', '', 'BRAM', 'and his soup', '', 'WICK', 'most of him', '', 'PENNY', 'doors, holding of', '', 'THE BAKER', 'buns, wrangling of', '', 'THE CHILD', 'standing very still', '', 'THE FISH', 'as Something Large', '', 'NANA PELL', 'asleep throughout', '', 'THE PEEL', 'a very long arm', '', 'LUMP A, LUMP B', 'and 9,112 others', '', 'A CHAIR', 'also Table', '', 'KING VESPER', 'lighting', '', 'STAIRS', 'by everybody', '', 'THE HAND', 'you', '', 'WITH THANKS TO', 'the potato'];

// The endings. at: seconds from the start of the song. Each one is a beat: who says what, and when.
export const FINISH = [
  [2, k('Gently, now. Mind your heads.')], [9, o('It is MOVING! Bram! The shadows are MOVING!')], [16, w('I\'ve never seen the other end of it.')], [23, p('Budge up. You\'re on my glove.')], [30.5, o('One. Two. Three. Four. ...Five.')], [38, b('Oh. It goes GREEN. Just there, at the edge. Nobody ever told me.')], [46, b('I had a feeling, before. This is it. I\'ve finished it.')], [52.5, k('Ohh. My ELBOWS.')], [58, w('Hey. Thanks for coming in the house with me.')], [63, o('Goodbye, Hand! You said it FIRST! You PROMISED, and you DID!')], [68, b('Goodnight. Mind the step.')],
];
export const SAVED = [
  [1.5, p('Right. Wick, planks. Odile, hold that. HIGHER. Bram, stop helping.')], [8, w('This one\'s from the INN!')], [14, k('Oh, I couldn\'t possibly.')], [18, p('Let go. Let GO. It\'s on the shelf. Let go of it.')], [23, k('...')], [26, k('Good heavens. I have a LAP.')], [31, o('It is a SHELF! With the SUN on it! We have defeated the EVENING with SHELVES!')], [38, b('Soup, then. There\'s a place for you. There always is, whenever you\'re passing.')], [45, w('You\'ll come back though. You said.')], [50, p('Course they will. They\'ve left their gloves.')],
];
export const HANDED = [
  [1, w('What does this one do?')], [5, o('It is so LIGHT! I thought that it would be HEAVY!')], [10, b('It asks a question. Shall I read it out? It says: Continue?')], [15, p('Well, go on. All together. That big one.')], [20, n('(They press it.)')], [22.5, w('There\'s FLOOR! Pen! There\'s floor out here!')], [30, o('It is not on the MAP! Nobody has been here! WE have not been here!')], [37.5, b('I don\'t know what happens next. ...I don\'t KNOW what happens next!')], [45, p('That hill\'s wonky. I LIKE it.')], [52, k('Would you wait? I have never been anywhere. I should so like to come.')], [59, w('Hand! HAND! You coming?')], [66, o('It is all right! They will catch us UP! They always come BACK!')], [71, o('...Continue?')],
];
// Whatever you chose, there is one more line on the card.
export const LASTLINE = M => [
  M.said.end === 'finish' ? n('(It is dark, and there are stars, a great many more than four. Nobody is holding anything.)') : M.said.end === 'save' ? n('(Saved. It is evening. There is somebody whistling, and somebody else asking them, please, not to.)') : n('(You can hear them for a long time, and then you can hear them arguing about which way, and then it is only the wind, in a place with no name.)'),
  n('(The green light blinks. There is one more line on the card, under all of the others. It is from 1999, and it has never been read.)'),
  { ...n('\'sorry guys. didnt want it to be over. if anyone finds this, say hi to them for me. they like potatoes\''), snd: 'heal' },
  { ask: [
    { say: '(Write: I told them.)', do: say('card', 'told'), then: [n('(You write it underneath. It fits.)')] },
    { say: '(Write: They\'re fine.)', do: say('card', 'fine'), then: [n('(You write it underneath. The light goes steady.)')] },
    { say: '(Leave the card in.)', do: say('card', 'left'), then: [n('(You leave it where it is, a bit crooked, for the next one.)')] },
  ] },
];
export const STAYED = {
  odile: [[M => M.said.end === 'finish' ? o('We watched it go DOWN, Hand! And then, do you know, there was still a US!') : M.said.end === 'save' ? o('He has a LAP! Wick has been sitting in it! There is an ECHO!') : o('We came back for the SAUCEPAN! We have been to a place with TWO SUNS, and nobody had been HOLDING either of them!')], [o('TODAY! ...I only like saying it.')]],
  bram: [[M => M.said.end === 'finish' ? b('It was not at all how I thought. It was only a colder sort of evening, with better stars.') : M.said.end === 'save' ? b('One could do worse than a shelf.') : b('I have been in a morning. My knees were dreadful. I recommend it.')], [b('Five bowls. I have stopped counting them, and they are still five.')]],
  wick: [[M => M.said.end === 'hands' ? w('I pressed ALL of them. One of them does a JUMP.') : w('Pen says I\'ve got to go to bed. There\'s never BEEN a bed. It\'s never been BEDTIME.')], [w('I nicked the sun. Only a bit off the side. Don\'t tell him.')]],
  pen: [[p('My back doesn\'t know what to do. I keep leaning on things. I leaned on Bram, and he fell over.')], [p('Off you go, then. We\'ve got this end.')]],
  king: [[M => M.said.end === 'finish' ? k('I can put my arms DOWN. Look. ...Up. ...Down. I may never stop.') : M.said.end === 'save' ? k('It is only a shelf. I thought of prayers, and armies. I never once thought of a shelf.') : k('I walked as far as the second hill. I have put it down there, by the houses. It seems to like it.')], [k('Good evening. It is, isn\'t it?')]],
  portrait: KEEP.portrait, tea: KEEP.tea, ledge: KEEP.ledge, hat: KEEP.hat, notes: [[n('(\'Then what do they do on Monday? - T.\' Somebody has written under it, in four different hands and one very large one. It says: SOUP.)')]], slot: [[n('(The card, with its sticker, and its light. OURS.)')]],
};
export const KEEPCHAT = [
  ['wick', 'Is he HEAVY? The sun?', 'king', 'It is mostly awkward.'], ['pen', 'Do the Duke!', 'king', 'I shall not do the Duke in company.'], ['odile', 'FOUL! ...No. Nice-ish! TYRANT!', 'king', 'Oh, that was very good.'], ['bram', 'Are you eating properly?', 'pen', 'I\'m holding a DOOR, Bram.'], ['wick', 'Pen. Pen. Pen. Pen.', 'pen', 'WHAT, potato?'], ['odile', 'I counted, and it is FIVE!', 'bram', 'It is six, with him.'], ['king', 'Is it raining, down there?', 'bram', 'Only upward.'],
];
export const KEEPNAMES = { pen: 'Penny', king: 'King Vesper', last: 'The last door', portrait: 'A painting', tea: 'Tea, for one', ledge: 'The edge', hat: 'A hat', notes: 'The last page', slot: 'A slot, with a card in it' };
export const KEEPTIPS = F => F.last ? ['The wall comes a step nearer every turn. Hurting it at THE END sends it back.', 'Names hurt whoever they reach. Turn one back at the wall, and it hurts the wall.', 'Penny\'s Hold stops the wall for a turn, if she is close and facing it.', 'Something solid stops a name. So does a shield.'] : ['E throws its three bars. The gaps between them are safe.', 'N goes the way that it is written: across, back, and across.', 'D rolls in a curve. Something solid stops it, and hurts it.', 'A friend who trusts you may have moved something already. Look for the note.'];
export const KEEPBARKS = {
  zig: [['wick', 'It goes SIDEWAYS!', 'pen', 'Then stand the OTHER side!'], ['odile', 'I have been spelled AT!', 'bram', 'You\'re doing very well.']],
  wheel: [['pen', 'Mind your FEET!', 'wick', 'I ONLY HAVE FEET!'], ['bram', 'I have been rolled on by a D.', 'odile', 'It is a PASS, Bram!']],
  credits: [['bram', 'I saw my name go by.', 'odile', 'It is spelled RIGHT!'], ['wick', 'It says I\'m MINOR!', 'pen', 'You ARE a minor!']],
  line: [['odile', 'Who is the BEST BOY?', 'wick', 'ME!'], ['wick', 'I got hit by a CHAIR\'s NAME!', 'bram', 'It had a double part.']],
  hold: [['pen', 'I\'VE got this end!', 'wick', 'She\'s GOT it!'], ['pen', 'Is that ALL you\'ve got?', 'king', 'Please do not ask it that.']],
  shove: [['pen', 'OFF you go!', 'odile', 'MAGNIFICENT!'], ['pen', 'And STAY out!', 'bram', 'Firm. But fair.']],
};
