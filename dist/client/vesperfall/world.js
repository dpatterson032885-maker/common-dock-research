// Vesperfall • pilgrimage ledger and permanent roads
const Realm=(()=>{
'use strict'
const lands=['Mourning Vale','The Briar Court','Tidewake','Furnace Keep','The Gilt Vaults','Inkminster','White Tor','The Glass Choir','The Drowned Deep','Ember Crown','The Star Causeway','The High Basilica']
const sites=[[9,42],[19,15],[15,77],[30,38],[46,22],[45,53],[60,36],[74,15],[83,80],[83,44],[90,26],[95,11]]
const links=[[0,1],[0,2],[0,3],[1,4],[2,5],[3,6],[4,6],[5,6],[4,7],[5,8],[6,9],[7,9],[8,9],[9,10],[10,11]]
const sigils=['Cypress','Thorn','Pearl','Anvil','Topaz','Quill','Winter','Opal','Tide','Ember','Comet','Seraph']
const trophies=['Hound’s Tooth','Rootlace','Siren’s Breath','Brazen Heart','Key of Coins','Occult Lens','Hoarfrost','Gorgon’s Eye','Black Pearl','Sphinx’s Seal','White Pennon','Crown of Dawn']
const effects=['Longer chain • +1 power','Hold Jump to slow your descent','A second dash in midair','A burning chain • +1 power','Earn extra silver','Air jump • tap Jump again','A frost chain • +1 power','Rites split into three','Healing also restores focus','A solar chain • +1 power','Longer invulnerability after a hit','The high altar opens']
const regalia=['Bellmetal','Houndfang','Firebrand','Rimecoil','Sunspike','Vesper Star']
const inks=['#ffd782','#85efff','#ff8141','#90bbff','#fff297','#ff93da']
const tuples=[
 ['Brother Lio','his brass clapper','I rang the minute bell for forty years. When we fled, the children carried it. I dropped the clapper.','Let them ring it as fast as they like. There are no hours I need to keep.','Candlewick','Urns mend a wound'],
 ['Fen the Weaver','a hazel shuttle','My coat is done save one sleeve. You seen a shuttle? It has a tiny dog carved into the wood.','Watch. Pull this little thread and the dog chases its tail.','Briar Thread','Hitting foes refills focus faster'],
 ['Captain Iri','a knotted rope','Twelve hands I had on the Gull. Twelve knots in the rope. It washed up somewhere inland.','Count again. There are thirteen. The last one is mine.','Keel Knot','A longer dash'],
 ['Ysabet','her master’s die','A maker marks the heel of a blade. Find the die, before every sword we made is claimed by the king.','We were twenty smiths in that shed. See how our names fit inside one another.','Cinder Rose','Lash damage +1'],
 ['Pell','a tin farthing','A king’s ransom lies here but my girl’s first coin is tin. She bought the moon from me with it.','I shall have to hang a ladder from her window.','Moon Coin','Twice the silver'],
 ['Old Canto','a painted leaf','I smuggled a page out of the census. It has the names of everyone in my street. The guards found it.','Now we can put the street back. Start at the baker’s door.','Paper Crane','Rites cost less focus'],
 ['Sanna','a yak bell','I have come to call my herd down the mountain. Somewhere beneath the snow lies the only bell they know.','Hush. Listen. All that thunder and not a cloud in the sky.','Wool Talisman','Two extra hearts'],
 ['The Glazier','a violet prism','The children paid me for a rainbow. A raven took the violet glass. Seven years I have owed them one colour.','Seven years and they are all still here at the window.','Violet Star','Rite damage +3'],
 ['Brother Salt','a diving weight','I keep rising to the surface. There is something at the bottom that I promised to bury.','I laid the old anchor down. Even a ship deserves a grave.','Lead Cross','Resist knockback'],
 ['The Last Cook','an iron spoon','I stayed for the ovens. The bread rose the very hour the walls fell. Have you seen my long spoon?','There is a queue already. An army has to eat, whoever wins.','Iron Lily','Restore life after five defeats'],
 ['Nell','a marching drum','My father lent the moon our drum. She has kept it all this while.','The skin is silver where her hands have been.','Marching Moon','Reach extends by 25'],
 ['A nameless singer','a pitch pipe','I hear an organ sounding a single note over and over. I think it is waiting for me to join in.','That was all it needed. A second voice.','Night Hymn','One extra flask']
]
const sayings=[
 ['The sun went down at the stroke of noon. The sexton kept ringing until his hands bled.','The Hound has never left that door. They say it was set there to keep something in.','Pray at a blue flame and the old roads remember your steps.'],
 ['The queen planted one tree for every soldier who came home. She never counted the ones who did not.','Mind the flowers. They turn their faces to whoever is carrying a blade.','When you take the last step off a cliff, stretch your arms. The forest may catch you.'],
 ['A hundred vessels set out to kill the singer. You can still see their lanterns under the pier.','No ferryman will cheat you here. They take the coin after you cross.','I keep sweeping sand from this door. I used to live on the third floor.'],
 ['The bull knows the sound of a hammer. It thinks every strike means another nail in its collar.','When the vents begin to glow, give them room to breathe.','We cast bells here once. Then the soldiers came with their measurements.'],
 ['I cut open a purse that would never empty. Inside was the torn lining of a hundred coats.','A black feather falls every time a coin changes hands.','Keep a little silver for the forge. The dead will sell you astonishing things.'],
 ['Do not let the moth see you read. It takes the page for a wing and tries to set it free.','The last room in this library contains all the things its authors struck out.','I shelved a river once. We kept it in geography until the banks gave way.'],
 ['We built a house of ice around the stag to keep it warm. By spring it was gone. The house kept growing.','The dead travel with the wind. It is quicker to whisper than to shout.','I still set two plates. It hardly costs a thing.'],
 ['The queen ordered every window silvered. Her daughters grew up without a glimpse of the sea.','Never stand where a shaft of light comes to a point.','The glazier made the first mirror with a handful of sand from Tidewake.'],
 ['You can hear the bones of whales knocking against the roof at high tide.','The great fish took the whole harbour in one mouthful. We wanted to know if our houses were still here.','The lamps down here never had wicks. They are alive.'],
 ['There is no ash on the throne. Even now somebody dusts it every morning.','The king answered his own riddle. The court is still applauding.','Once a year we baked a little clay crown into the bread. Nobody ever found it.'],
 ['This bridge was built from both ends. At the centre there is a gap the width of a finger.','If you hear the hoofbeats, step away from the rail.','I carried a letter all this way. The address is a patch of sky.'],
 ['At the top of the stair a hand is painted on the ceiling. The fingers point down.','Lucifer took the sun in payment for a debt no living man remembers.','The great doors have no handles on this side. The hinges are made of sound.']
]
const challenges=[
 'The road is closed. I have heard what walks behind you.',
 'Lay down your iron. Stay until the trees grow over us.',
 'There is a place at my table. I kept it dry for you.',
 'I remember the hand that struck the first blow.',
 'All that you carry was promised to me.',
 'Who sent you? What did they tell you? Which of them is watching?',
 'One more footprint and there will be no clean snow.',
 'I have worn every face but yours.',
 'I swallowed the sea. There is room yet.',
 'Kneel and I shall let you tell the story.',
 'I rode all night to bring this sentence to your door.',
 'You have come a long way to kill the bearer of light.'
]
// A road may be left at either wayshrine. Its far gate always demands its own seals.
const layout=[[6,52],[22,19],[22,52],[22,85],[39,18],[39,52],[39,85],[53,52],[65,18],[66,51],[65,85],[78,16],[78,86],[84,52],[96,52]]
const paths=[
 [[1],[3],[2]],[[2],[7],[4]],[[1],[3],[5]],[[2],[7],[6]],
 [[1],[5],[6,2]],[[4],[6],[7]],[[3],[5],[4,2]],
 [[8],[10],[9]],[[9],[11],[10,11]],[[8],[10],[11,12]],
 [[9],[12],[8,12]],[[8],[9],[13]],[[10],[9],[13]],[[11],[12],[14]]
]
// Map indices stay spatially consistent. Specific roads switch around the hub between marches.
function roads(t,n,i){
 const sw=(k,a,b)=>k===a?b:k===b?a:k
 const map=k=>{if(t%2)k=sw(k,1,3);if(t%3===1)k=sw(k,8,10);if(t%4>=2)k=sw(k,11,12);return k}
 return paths[map(n)][i].map(map)
}
const id=(t,n)=>n===15?-1-t:t*15+n
const vow=[3,1,5,2,6,3,2,1,6,5,4,7],lost=[9,6,11,8,12,10,9,12,8,4,10,2]
const vaults=[[0,1,1],[4,0,1],[1,0,2],[6,1,2],[2,1,5,3],[0,0,5,3],[1,1,6],[3,0,6],[2,0,6],[6,1,9],[3,0,9],[1,0,9]]
const runes=[
 ['Daybreak','Strikes at full health deal +2 damage','#ffc970'],
 ['Greenfire','Each eighth lash hit restores one heart','#90ff97'],
 ['Wake','Dashing sends out a sea spark','#7cdfff'],
 ['Red iron','A crouching strike breaks guards and deals +2 damage','#ff6448'],
 ['Midas','Every kill restores a quarter of your focus','#fff176'],
 ['Marginalia','A second blast follows each cast','#dc94ff'],
 ['Hail','Your whip recovers faster','#bffbff'],
 ['Refraction','All spells split and strike harder','#fa8ae6'],
 ['Undertow','Every sixth blow restores one flask','#39e6ce'],
 ['Ash','Double whip damage below half health','#ff8754'],
 ['Perihelion','Jumping strikes deal +2 damage','#a7aaff'],
 ['Canticle','Rites cost half the usual focus','#ffe1ae']
]
const trial=(s,t)=>vaults[t].slice(2).filter(k=>!s.won[k])
const rune=s=>runes[s.rune]
const key=(t,n)=>sigils[t]+' '+({4:'Sun',6:'Moon',8:'Censer',10:'Chalice'}[n]||'')
const stars=[4,6,8,10]
const has=(s,t)=>!!s.won[t]
const roomName=(t,n)=>n===15?Annex.names[t]:n===14?'The high altar':Paths.name(t,n)
const open=(s,t,n)=>n!==7&&n!==13||stars.slice(n===7?0:2,n===7?2:4).every(k=>s.done[id(t,k)])
const relic=(s,t,n)=>stars.includes(n)&&!s.done[id(t,n)]
// Each newly won artefact fits old doors. These crossings require a return trip.
const rifts=[
 [0,1,1,1,[]],[0,3,1,2,[]],[0,0,2,3,[0,1,2]],
 [1,5,0,4,[0,1]],[2,5,1,5,[0,2]],
 [3,2,0,6,[3,4,5]],[4,7,0,7,[3,4]],[5,7,1,8,[3,5]],
 [6,3,1,9,[6,7,8]],[9,0,0,10,[9]],[0,0,0,11,[10]]
]
const gateReq=(s,r)=>r[4].filter(i=>!has(s,i))
const count=s=>Object.keys(s.won).length
const rank=s=>[0,3,6,9].reduce((v,i)=>v+Number(has(s,i)),0)+(s.master?1:0)
// The collision window and rendered chain share the same extension and height.
const whip={contact:.42,release:.77,height:low=>low?17:24.5}
const lash=s=>({power:1+rank(s)+Number(s.charm===3),reach:102+rank(s)*11+(s.charm===10?25:0),name:regalia[rank(s)],color:rune(s)?.[2]||inks[rank(s)]})
const maxHP=s=>6+s.vitality+(s.charm===6?2:0)
const flasks=s=>1+s.glass+(s.charm===11?1:0)
const cost=s=>Math.ceil((s.charm===5?35:55)*(s.rune===11?.5:1))
function newSave(){return {v:1,won:{},runes:{},rune:-1,returns:{},done:{},memo:{},where:[0,0,0],last:[0,0,0],silver:0,quest:{},charm:-1,vitality:0,glass:0,magic:0,master:false,deaths:0,kills:0,secs:0,cleared:false}}
return {vow,lost,vaults,runes,trial,rune,lands,sites,links,sigils,trophies,effects,tuples,sayings,challenges,layout,roads,id,key,stars,has,roomName,open,relic,rifts,gateReq,count,rank,whip,lash,maxHP,flasks,cost,newSave}
})()
