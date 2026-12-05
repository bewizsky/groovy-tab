// Original, non-predictive readings. Arcana numbering follows the RWS convention.
const majors=[
 ['The Fool','Beginnings · Trust','A fresh chapter asks you to make a move before you can see how it ends. Curiosity can be useful even when confidence is missing.','What small first step would be worth taking, even without certainty?'],
 ['The Magician','Skill · Intention','You may have more to work with than you think. A clear purpose can turn scattered skills and resources into something concrete.','What do you already have that could help you start?'],
 ['The High Priestess','Intuition · Stillness','Not everything needs an immediate answer. Make room for the quiet signals you miss when you rush to explain things.','What do you notice when you stop trying to settle the question?'],
 ['The Empress','Care · Creativity','Growth often comes from steady attention rather than pressure. Think about what would help a person, a project, or your own energy thrive.','What could you nourish this week instead of trying to force it?'],
 ['The Emperor','Structure · Boundaries','A good structure protects the things that matter. It can be a plan, a boundary, or simply deciding what is and isn’t yours to handle.','Where could a clear rule give you more freedom?'],
 ['The Hierophant','Tradition · Learning','An established practice can give you a useful starting point. You can learn from it without keeping every rule.','Whose example helps you, and what would you adapt for yourself?'],
 ['The Lovers','Alignment · Choice','A meaningful choice asks which of your values you’re willing to act on. That can apply to a relationship, a promise, or a path of your own.','What would you choose if you didn’t need to impress anyone?'],
 ['The Chariot','Direction · Resolve','Progress depends less on speed than on bringing competing impulses in the same direction. Choose a goal worth steering toward.','What would get easier if you stopped pursuing two different destinations?'],
 ['Strength','Courage · Gentleness','You don’t have to overpower a feeling to work with it. Patience and self-control can carry more weight than a dramatic reaction.','What would a gentler kind of courage look like today?'],
 ['The Hermit','Solitude · Discernment','A little distance from other people’s opinions can make your own priorities easier to hear. Solitude can be useful without becoming isolation.','Which question would benefit from some time alone?'],
 ['Wheel of Fortune','Cycles · Change','Conditions change even when you do everything the same way. Notice what you can influence, and be ready to adjust what you cannot.','What’s a pattern you can respond to differently this time?'],
 ['Justice','Fairness · Accountability','Try putting the facts, the assumptions, and the consequences on separate sides of the ledger. A fair decision may still be uncomfortable.','What would feel fair if you looked at this from both sides?'],
 ['The Hanged Man','Pause · Perspective','Waiting can be a choice, not just a delay. If pushing harder isn’t helping, a different angle might show what you’ve been trying not to see.','What becomes possible if you stop insisting on the usual solution?'],
 ['Death','Endings · Renewal','This card is about letting something end, not a prediction of physical death. An old role, routine, or expectation may no longer fit.','What could you put down without having to deny that it once mattered?'],
 ['Temperance','Balance · Integration','Two things that seem opposed can make a better rhythm together. Try a modest adjustment rather than swinging from one extreme to another.','What would a workable middle ground look like in practice?'],
 ['The Devil','Attachment · Awareness','A habit or story can feel inevitable even when you have some choice in it. Naming what keeps you hooked can give you room to act.','What do you keep reaching for, and what need is underneath it?'],
 ['The Tower','Disruption · Clarity','When an assumption cracks, you can see what it was holding up. Focus first on what remains sound, not on rebuilding everything as it was.','What truth gets easier to admit when the old explanation stops working?'],
 ['The Star','Hope · Recovery','Hope can be quiet and practical. After a difficult stretch, one small sign of recovery can be enough to build on.','What has been helping, even a little, that deserves more time?'],
 ['The Moon','Uncertainty · Imagination','In low light, imagination fills the gaps. Notice which parts of the story you know and which parts you’ve supplied yourself.','What do you actually know, and what can wait until you know more?'],
 ['The Sun','Clarity · Joy','A little openness can make a complicated situation simpler. Enjoy what’s good without turning it into another thing you have to earn.','What’s one good thing you would let yourself enjoy today?'],
 ['Judgement','Reflection · Renewal','Looking back can help you choose your next direction without reducing yourself to past mistakes. Notice what you’ve learned, then decide what to carry forward.','What would you do next if you treated the past as information, not a verdict?'],
 ['The World','Completion · Integration','Something has come full circle. Take a moment to see what you completed and what you can bring into the next chapter.','What deserves a proper ending before you begin something new?']
];
const ranks=['Ace','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Page','Knight','Queen','King'];
const suits=[
 {name:'Wands',mark:'✷',accent:'#f3a365',focus:'initiative, creative energy, and ambition',entries:[
  ['A spark','Notice the idea that keeps returning. What quick experiment would give it a real chance?'],
  ['Choosing a direction','You don’t need to pursue every possibility. Which one would you be curious to explore first?'],
  ['Looking ahead','The first step has set things in motion. What can you prepare while the results catch up?'],
  ['A shared milestone','Stop long enough to recognize what’s working. Who would you like to celebrate with?'],
  ['Creative friction','Competition may be getting in the way of useful disagreement. What could you learn if nobody had to win?'],
  ['Recognition','Let yourself take credit for the work. Who helped you get here, and how might you thank them?'],
  ['Holding your ground','Not every challenge needs a defense. What principle is actually worth standing up for?'],
  ['Momentum','Things can accelerate quickly. What deserves a deliberate decision before you get carried along?'],
  ['Resilience','You can protect what you built without staying on guard all the time. What support would let you rest?'],
  ['Carrying too much','Being capable doesn’t make every obligation yours. What could you put down or share?'],
  ['Curiosity','Follow an interest long enough to learn something, without needing it to become a project. What calls to you?'],
  ['Bold motion','Enthusiasm can open doors. Where would an extra moment of thought make your next move better?'],
  ['Creative confidence','Make the room warmer, not smaller, when you take up space. Who might find courage in seeing you try?'],
  ['Purposeful leadership','A clear direction helps others bring their strengths. What would you invite people to build with you?']]},
 {name:'Cups',mark:'❦',accent:'#9cd8ea',focus:'feelings, connection, and imagination',entries:[
  ['Emotional openness','Make space for a feeling you usually hurry past. What happens if you let it be there without solving it?'],
  ['Mutual connection','Good connection leaves room for both people. Where is the effort meeting in the middle?'],
  ['Friendship','Support can look like sharing something ordinary. Who would you enjoy checking in with?'],
  ['A quiet pause','Nothing feels inviting when you’re overwhelmed. What might get your attention after a real break?'],
  ['Loss and perspective','You can acknowledge what hurt without overlooking what remains. What kind of support would feel right?'],
  ['Memory','A warm memory can show you what you miss. How could you bring a little of that into the present?'],
  ['Many possibilities','Fantasy can be useful until it replaces a choice. Which option would still appeal if you had to try it today?'],
  ['Moving on','Leaving something can be an honest choice even if it isn’t awful. What no longer meets you where you are?'],
  ['Contentment','Notice what already feels like enough. What would you appreciate if you stopped comparing it?'],
  ['Shared belonging','A sense of home often grows through small rituals. What could you make time for with someone you care about?'],
  ['Emotional curiosity','Give an unexpected feeling a chance to tell you something. What might it be asking for?'],
  ['An invitation','There’s room for romance or imagination, without promising how things will turn out. What gesture feels sincere?'],
  ['Compassionate attention','You can listen closely without taking on the whole problem. What would kind boundaries look like?'],
  ['Emotional steadiness','Make space for feelings while keeping a clear head. What would it look like to respond instead of react?']]},
 {name:'Swords',mark:'✦',accent:'#c9c5ff',focus:'thought, communication, and decisions',entries:[
  ['A clear thought','A direct question may cut through the noise. What could you ask in one sentence?'],
  ['A difficult choice','Putting off a decision can buy time, but it can’t supply the missing facts. What would help you choose?'],
  ['Honest pain','Some truths hurt before they help. What would you say to yourself without making the pain a personal failure?'],
  ['Rest','Give your mind a proper pause. What can wait while you recover enough to think clearly again?'],
  ['The cost of winning','Being right isn’t always worth the damage of a fight. What outcome would you rather protect?'],
  ['A transition','Moving on doesn’t mean you leave every problem behind. What can you carry more lightly into the next place?'],
  ['Strategy','Discretion can be useful, but secrecy has a cost. What would be easier if you were a little more direct?'],
  ['A limiting story','A situation may feel more fixed than it is. Which part is an actual constraint, and which part is a fear?'],
  ['Worry','An anxious thought can sound like evidence. What would change if you called it a possibility, not a fact?'],
  ['A hard ending','You don’t have to keep reopening the same decision. What would make tomorrow simpler?'],
  ['Good questions','Stay curious before making an argument. What detail have you not checked yet?'],
  ['Thinking fast','Urgency can be useful when it’s real. What part of this has to happen now, and what doesn’t?'],
  ['Clear boundaries','Plain speech can be kind when it ends confusion. What truth could you say without adding a jab?'],
  ['Sound judgment','A decision needs reasons you can explain, not just authority. What would make your conclusion more fair?']]},
 {name:'Pentacles',mark:'✺',accent:'#e8d188',focus:'work, resources, and life’s practical foundations',entries:[
  ['A practical opening','A promising idea needs a place to grow. What small, tangible step would turn it into something real?'],
  ['Juggling priorities','Balance doesn’t mean giving everything equal time. What needs more attention now, and what can wait?'],
  ['Working together','Different skills can make the whole job easier. Whose perspective would improve the result?'],
  ['Holding on','Saving or protecting something can be sensible. Where has caution started to cost more than it protects?'],
  ['Difficulty and support','A tough stretch can make the available help hard to see. What’s one practical kind of support you can ask for?'],
  ['Give and take','Consider how help moves in both directions. What can you offer, and what would you be willing to accept?'],
  ['Patient effort','Check whether your steady work is growing into what you want. What would you continue, change, or stop?'],
  ['Practice','Getting better can look like doing small things carefully. What is one skill you can practice on purpose?'],
  ['Independence','Enjoy the room your patience and effort have made for you. How could you use that freedom well?'],
  ['A lasting foundation','Some work pays off beyond the moment you finish it. What would make the next person’s job easier?'],
  ['Learning by doing','Pick something small enough to finish. What could you make, fix, or test this week?'],
  ['Reliability','A steady pace can be more useful than a dramatic push. What commitment is modest enough to keep?'],
  ['Practical care','Look for a concrete way to make life more workable. What comfort or resource have you been overlooking?'],
  ['Stewardship','Success comes with choices about what to protect and share. What are you building that you want to last?']]}
];
export const tarotDeck=[
 ...majors.map(([name,keywords,meaning,prompt],n)=>({id:'major-'+String(n).padStart(2,'0'),name,type:'Major Arcana',rank:String(n),keywords,meaning,prompt,accent:'#efcb85',major:true})),
 ...suits.flatMap(({name:suit,mark,accent,focus,entries})=>entries.map(([keywords,prompt],i)=>({
  id:suit.toLowerCase()+'-'+(i+1),name:ranks[i]+' of '+suit,type:i>=10?'Minor Arcana · Court card':'Minor Arcana',suit,rank:ranks[i],number:i+1,keywords,
  meaning:'The suit of '+suit+' centers on '+focus+'. This card invites reflection on '+keywords.toLowerCase()+'.',prompt,mark,accent,major:false
 })))
];
export function tarotCards(filter){return filter==='major'?tarotDeck.filter(c=>c.major):filter==='all'?tarotDeck:tarotDeck.filter(c=>c.suit===filter)}
export function shuffleTarot(cards,random=Math.random){
 const mixed=[...cards];for(let i=mixed.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[mixed[i],mixed[j]]=[mixed[j],mixed[i]]}return mixed;
}
