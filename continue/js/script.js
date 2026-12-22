// Everything anybody says. The heroes call you the Hand, because a white glove is all they have ever seen of you.
// Odile declares things. Bram doubts them. Wick talks so nobody notices the parts of him that are missing.
export const HELLO = [
  { who: 'wick', text: 'Nobody move. Nobody breathe. The Hand just twitched.' },
  { who: 'odile', text: 'HA! What did I say? I said the Hand would come back! I said it every single morning!' },
  { who: 'bram', text: 'You did. Loudly. Before breakfast. For twenty-seven years.' },
  { who: 'odile', text: 'I had a speech ready and now I have forgotten all of it. It is you, isn\'t it? Our Hand?' },
  { ask: [
    { say: 'Of course it\'s me.', set: 'bluff', then: [{ who: 'odile', text: 'I KNEW it! Nobody else has a wrist like that!' }, { who: 'bram', text: 'Hm. New glove, though.' }, { who: 'wick', text: 'Bram. Be normal for one minute. For me.' }] },
    { say: '(Say nothing.)', set: 'quiet', then: [{ who: 'odile', text: 'Too moved to speak. I understand completely. I am also moved.' }, { who: 'wick', text: 'Or they forgot our names. You forgot our names, didn\'t you?' }, { who: 'bram', text: 'It\'s written over our heads, Wick.' }] },
    { say: 'I\'m someone else.', set: 'truth', then: [{ who: 'odile', text: 'HA! Oh, I missed that joke!' }, { who: 'bram', text: 'They never made that joke, Odile. Not once.' }, { who: 'wick', text: '...Bram, why did you say it like that?' }] },
  ] },
  { who: 'wick', text: 'Hey, um. Sorry to spoil the reunion. Is the scenery supposed to be looking at us?' },
];
export const WIN = kept => [
  { who: 'wick', text: 'We won. We WON! Did you see that arrow turn round? I nearly died and it was BEAUTIFUL!' },
  { who: 'odile', text: 'As it has always been! The Hand guides, and we strike!' },
  { who: 'bram', text: 'The Hand used to press Attack, Odile. Only Attack. For forty-one hours.' },
  ...{
    bluff: [{ who: 'odile', text: 'Then the Hand has been practicing! As have I! I did four hundred push-ups while we were frozen!' }, { who: 'bram', text: 'People do change, I suppose. Even their handwriting.' }],
    quiet: [{ who: 'wick', text: 'Maybe that\'s why they\'re so quiet. They\'re concentrating.' }, { who: 'bram', text: 'Maybe. I would like to hear them say one thing about us that isn\'t written over our heads.' }],
    truth: [{ who: 'wick', text: 'They did say they were someone else. At the start. You laughed.' }, { who: 'odile', text: 'Because it was funny! ...It was funny, wasn\'t it?' }],
  }[kept || 'quiet'],
  { who: 'odile', text: 'Enough! We ate the last of the soup in 1999, and I would like some more. To the inn!' },
];
export const LOSE = ['Get up, get up, get up...', 'It is only a scratch. It is several scratches.', 'I did say we should have stayed at the inn.'];

// Shouted while time runs. Two halves make a conversation, and it hangs in the air if time stops halfway.
export const BARKS = {
  bounce: [['odile', 'Return to sender!', 'wick', 'She practices those.'], ['odile', 'No, thank you!', 'bram', 'Such manners.'], ['odile', 'I felt nothing!', 'bram', 'You say that every time.']],
  block: [['odile', 'Bad dog!', 'wick', 'It\'s a DOG?'], ['odile', 'You may not eat me!', 'bram', 'Well reasoned.']],
  own: [['wick', 'They shot THEMSELVES!', 'bram', 'I am enjoying this.'], ['wick', 'Is that allowed?', 'odile', 'It is ENCOURAGED!'], ['bram', 'Oh, that was elegant.', 'wick', 'Bram said a nice thing!']],
  back: [['wick', 'It\'s hollow back there!', 'bram', 'So are most villains.'], ['wick', 'Right in the plywood!', 'odile', 'Aim for the plywood!'], ['bram', 'Nobody ever finished them.', 'wick', '...Yeah. Weird.']],
  ouch_odile: [['odile', 'That tickled!', 'bram', 'It did not.'], ['odile', 'I MEANT to do that!', 'wick', 'Did she?']],
  ouch_bram: [['bram', 'My good robe.', 'odile', 'You have a good robe?'], ['bram', 'Ow. Noted.', 'wick', 'Hang on, old man!']],
  ouch_wick: [['wick', 'I needed that bit!', 'odile', 'Who touched the boy?'], ['wick', 'Ow! Still here! Mostly!', 'bram', 'Mostly?']],
  friendly: [['bram', 'Was that one of OURS?', 'wick', 'I didn\'t see anything.'], ['odile', 'I forgive you!', 'bram', 'I don\'t.']],
  fall: [['odile', 'That\'s one for me!', 'wick', 'That was MINE!'], ['wick', 'It just... fell over.', 'bram', 'Flat things do.'], ['odile', 'Timber!', 'bram', 'Literally.']],
  heal: [['bram', 'Hold still, all of you.', 'wick', 'Warm. Tingly. Weird.'], ['bram', 'There. Good as 1999.', 'odile', 'Better!']],
  toll: [['odile', 'ORDER! ORDER!', 'wick', 'My EARS!'], ['odile', 'Dinner is SERVED!', 'bram', 'It is not.']],
  hop: [['wick', 'Boing!', 'bram', 'Must you.'], ['wick', 'It\'s ROUND! It\'s so ROUND!', 'odile', 'Let me have a turn!']],
  hush: [['bram', 'Take your time.', 'wick', 'Did you just say that to an ARROW?']],
  slam: [['wick', 'It SQUASHES!', 'bram', 'I had gathered.'], ['odile', 'Rude!', 'wick', 'So rude!'], ['bram', 'Do not stand under it.', 'odile', 'I shall stand where I LIKE!']],
  clash: [['wick', 'They hit EACH OTHER!', 'bram', 'Geometry, Wick.']],
};
export const TIPS = [
  ['That arrow is on its way to Odile. Take hold of it and turn it away.', 'The lines are always right. {run} and watch it happen.'],
  ['Everyone has one order. {order} to change it. Try Odile\'s Guard.'],
  ['Their backs were never finished. A hit from behind does double.'],
  ['Three touches a turn. Put something back where it was and you get the touch back.'],
  ['Anything in the air hurts whoever it hits. It doesn\'t care who threw it.'],
  ['You can move people too, and the crate. Everyone holds perfectly still for you.'],
];
