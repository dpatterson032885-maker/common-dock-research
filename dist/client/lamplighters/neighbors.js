// House calls in chapter order. Positions 0–2 run left to right in the
// indicated room. The hint takes its furniture name from the room itself.
const Neighbors = [
 {
  name:'Dilly', sprite:14, title:'A Roar in Two Parts',
  hello:'I’m the head of the dragon in our play. My brother’s the tail. He’s ever so brave down there. I’ve got to roar in front of EVERYBODY.',
  ask:'He left a plan for the roar at the inn. Will you bring it back? I can’t get both of us through the door sideways.',
  place:0, spot:0, hint:'Look by the {spot} at the inn. He writes on the backs of old menus.',
  discover:'A menu folds out into a dragon. Under the soup, a note. “I get scared too. Give the tail a tug. I’ll roar with you.”',
  question:'We’ve got two voices and one dragon. How shall we do it?',
  answers:[
   {label:'Roar together',end:'Dilly gives the tail a tug. Two enormous voices shake the windows. Up in the tree, something much bigger roars back.'},
   {label:'Let the tail echo',end:'“Raar!” says the head. “Raar!” says the tail. Dilly tries a tiny “Mew?” The tail purrs. They fall over laughing.'}
  ],
  after:['We got a letter from the thing in the tree. It wants to play the princess.','We’ve got a new ending. The knight gives us a saucer of milk and we let him go.'],
  visitor:{name:'Bix',sprite:4,line:'You can hold your lamp up to the furniture if you like. I once found a whole week’s wages looking for a screw.'}
 },
 {
  name:'Joss', sprite:5, title:'The High Water Mark',
  hello:'Dad used to lift me onto his shoulders to read our tide gauge. Eleven years at high tide. Why did he keep cutting fresh marks?',
  ask:'I sent the old gauge to the shop to be planed smooth. Will you check those marks first?',
  place:1, spot:2, hint:'Check the {spot} in the shop. Look for a strip of blue wood with a brass end.',
  discover:'The brass end turns like a hinge. Under it, in a sailor’s small hand, “Joss in boots. Joss on tiptoe. Joss cheating outrageously.”',
  question:'He was measuring me. Oh, Dad. There’s room on the other side. Who gets it?',
  answers:[
   {label:'The children on the quay',end:'Joss fixes it to the ferry post. Six children form a line. The seventh is already standing on a bucket.'},
   {label:'Your dad, for a change',end:'Joss calls her father in. He takes off his hat, backs up against the wall, and rises very slowly onto his toes.'}
  ],
  after:['We’ve added a column for buckets. It’s been a good year for buckets.','He’s up half an inch since supper. I’ll check his socks later.'],
  visitor:{name:'Tilla',sprite:3,line:'We grow carrots in the lifeboats. In an emergency you just pull up as many as you need to sit down.'}
 },
 {
  name:'Gant', sprite:4, title:'One Last Purr',
  hello:'Our old cat slept on my chest for sixteen winters. After he died I put in a request for the echo of his purr.',
  ask:'The inn took delivery of a little parcel of ice for me. Will you fetch it? I’m having trouble going in there without him.',
  place:0, spot:1, hint:'Try the {spot} at the inn. They wrapped the parcel in his old red scarf.',
  discover:'The ice purrs. A second purr answers. Tucked into the folds of the scarf is a very real, very small grey kitten.',
  question:'Well, now. The ice will melt once I play it. Where shall we listen?',
  answers:[
   {label:'By the fire, together',end:'For one long minute the house sounds just as Gant remembers it. As the last drop falls, a smaller motor takes over.'},
   {label:'At his old spot in the inn',end:'The sound rolls under every chair in the inn. One by one, hands reach down to scratch a familiar pair of ears.'}
  ],
  after:['She sleeps on the left side of my chest. He liked the right.','The inn’s taken her on as a mouser. She’s asked to start small. Crumbs, chiefly.'],
  visitor:{name:'Yve',sprite:13,line:'Here’s a trick. Whisper into a snowball and put it in a friend’s pocket. I’ve had the hiccups delivered twice.'}
 },
 {
  name:'Hob', sprite:11, title:'The Overdue Orchard',
  hello:'I borrowed a book of adventures. I got to the bit where the pirate jumps, then the last page blew out of my hand.',
  ask:'It went in through the shop window. Will you find it before the librarian comes round?',
  place:1, spot:0, hint:'Check the {spot} in the shop. The paper was green and smelled of plums.',
  discover:'The page has taken root. On one leaf the pirate lands in a barrel of rum. On another she catches a cloud and sails away.',
  question:'The librarian says I can return a cutting. Which ending shall I put back in the book?',
  answers:[
   {label:'The barrel of rum',end:'Hob slips the leaf into the binding. A damp little cork pops out of the spine and rolls under the bed.'},
   {label:'The cloud ship',end:'Hob presses the leaf flat. A cool breeze turns back every page to the beginning. “Well, if you insist.”'}
  ],
  after:['The librarian says the barrel’s sprung a leak. The dictionaries are starting to slur.','We’re reading it outdoors these days. You should see the size of the sky that comes out.'],
  visitor:{name:'Maud',sprite:7,line:'I grew a pair of reading glasses from a cutting. Everything I read has a small chance of turning into a salad.'}
 },
 {
  name:'Rufus', sprite:6, title:'Second Billing',
  hello:'I do a sword dance in the market. Folks clap when I bow, then they stay another ten minutes to watch my shadow.',
  ask:'She’s taken a room at the inn to rehearse. She sent word there’s something for me there. Would you collect it?',
  place:0, spot:2, hint:'Look near the {spot} at the inn. She does all her business in black paper.',
  discover:'A black playbill shows a dancer with two bright swords. Below, in delicate pinpricks, “Rufus, will you be my shadow for a night?”',
  question:'She’s been following my feet for twenty years. I’d love to try following hers. How do we open?',
  answers:[
   {label:'Give her the first solo',end:'Rufus sets down his swords. For the first time in twenty years he watches the opening steps. She’s made some improvements.'},
   {label:'Start on opposite sides of a sheet',end:'Two figures turn in the lamplight. By the time the sheet falls, Rufus is holding two shadows and she has both the swords.'}
  ],
  after:['She’s teaching me the new steps. I’ve got the bow down pat.','Someone offered me a silver piece for my autograph. Hers cost two.'],
  visitor:{name:'Sybil',sprite:10,line:'Shade’s cheaper by the yard. I bought three yards and stitched myself a little patch of evening.'}
 },
 {
  name:'Bett', sprite:7, title:'Thumbprints',
  hello:'For forty years I pressed my thumb into every brick that left the kiln. On my last shift the crew made me a present out of clay.',
  ask:'It’s cooled at last. Could you pick it up from the shop? They’ve sworn the smith to secrecy.',
  place:1, spot:1, hint:'Try the {spot} in the shop. It’ll be wrapped in my old blue work shirt.',
  discover:'A clay bird fits in your palm. Each hole bears the print of a different thumb. Breath across the mouthpiece brings out a warm, low note.',
  question:'An ocarina! I used to whistle tunes for them all to work to. What should I play now?',
  answers:[
   {label:'Something they can dance to',end:'Bett starts a jig. The floor takes up the beat, brick by brick, all the way down the lane to the kiln.'},
   {label:'A lullaby for the night crew',end:'Bett picks out a tune she’d forgotten she knew. The bricks carry it home. A hundred pairs of heavy boots come off.'}
  ],
  after:['A fellow down the street wants a waltz. I’ll need him to move his good china first.','One of the apprentices came by to thank me. He’d never heard the end of it.'],
  visitor:{name:'Toss',sprite:5,line:'They let me name a new shade of red down at the works. I went with “Mind Your Elbows.”'}
 },
 {
  name:'Ivo', sprite:8, title:'All Rise',
  hello:'The palace gave my bread a medal. I pinned it to the loaf and now every time I open the oven the whole kitchen stands to attention.',
  ask:'The shop gives out royal warrants. Would you see if one covers the retirement of a decorated loaf?',
  place:1, spot:2, hint:'Check the {spot} at the shop. Look for the warrant with a little gold wheat sheaf.',
  discover:'The warrant reads, “After distinguished service, any member of the royal household may retire to a cottage or take up teaching.”',
  question:'His Crustiness has earned a rest. Where shall we send him?',
  answers:[
   {label:'A cottage by the duck pond',end:'Ivo cuts a little door into a round of cheese. The loaf settles in. An honor guard of ducks assembles on the bank.'},
   {label:'Put him in charge of the starters',end:'Ivo sets the loaf among the little jars. He salutes. Every lump of dough in the room rises to twice its size.'}
  ],
  after:['The ducks won’t let anyone past without a password. I’ve tried “Quack.”','First lesson was on the importance of a good long nap under a damp towel. I sat in.'],
  visitor:{name:'Dot',sprite:14,line:'If you curtsy to that empty suit of armor it curtsies back. Been at it all week. Somebody’s got to stop first.'}
 },
 {
  name:'Odette', sprite:9, title:'Tea at an Angle',
  hello:'Every time the town tilts, a cup slides across the lane to my window. Always hot. Always just enough honey.',
  ask:'I sent it back with a note asking who makes the tea. The inn caught the reply on the last tilt. Would you get it?',
  place:0, spot:0, hint:'Try the {spot} at the inn. The cup’s blue with one white star inside.',
  discover:'A note curls round the handle. “It’s Lu, across the lane. I’ve been trying to ask you over for months. My door’s on the ceiling again.”',
  question:'Lu! I know that laugh from the market. I’ve made a cake. How do we meet for tea?',
  answers:[
   {label:'Wait for the next tilt and slide',end:'Odette sits on a tray, cake held high. One small lurch and she lands on Lu’s doorstep. The cake lands neatly in Lu’s hands.'},
   {label:'Lay a board between your windows',end:'Odette sets two places on the board. Halfway through the first slice, Lu reaches across the lane to brush a crumb from her cheek.'}
  ],
  after:['We’re taking the tray up to the lookout tonight. It’s all downhill from there.','Lu painted a little line across the middle of the board. That’s where we leave the honey.'],
  visitor:{name:'Vim',sprite:11,line:'Fell off the observatory last week. Took me three days to drift back. I take sandwiches up there now.'}
 },
 {
  name:'Orla', sprite:13, title:'A Light in the Window',
  hello:'When my sister went to sea we made a code with our lamps. One blink for “I’m safe.” Two for “Come home.” Tonight she sent three.',
  ask:'We scratched the code on a bit of green glass as girls. It’s still at the inn. Will you read it for me while I watch the water?',
  place:0, spot:1, hint:'Hold your lamp to the {spot} at the inn. The little letters should show up on the wall.',
  discover:'Green letters swim across the wall. “Three blinks. I have somebody with me. Is there room?” Below, two crooked signatures.',
  question:'I’ve room enough. But we never thought of a signal for yes. What would you see from a boat?',
  answers:[
   {label:'Two lamps, side by side',end:'Orla sets out a lamp for each traveler. Two lights appear on the water. One bobs a great deal more than the other.'},
   {label:'Light every window in the street',end:'Orla calls to her neighbors. One by one, squares of gold open above the sea. A child on the boat starts counting aloud.'}
  ],
  after:['My niece is learning the code. Four blinks means she’s hungry. It’s been four blinks all afternoon.','My niece counted every window on the way in. Now she wants to knock on every door.'],
  visitor:{name:'Hal',sprite:0,line:'A lamp in the fog can look like a star. I once steered a ship six miles by somebody’s kitchen window. Fine soup.'}
 }
];
