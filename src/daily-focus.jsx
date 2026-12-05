import React,{useEffect,useState} from 'react';

const entries=[
 ['The journey of a thousand miles begins with a single step.','Laozi · Tao Te Ching, ch. 64 (traditional rendering)','Pick something you’ve delayed. Do its smallest visible step.'],
 ['Hope is the thing with feathers.','Emily Dickinson · poem 314','Send somebody a sentence that might make their day lighter.'],
 ['Be not simply good; be good for something.','Henry David Thoreau · Walden','Make one task today useful to somebody besides yourself.'],
 ['Nothing great was ever achieved without enthusiasm.','Ralph Waldo Emerson · Circles','Work on a favorite idea for ten minutes without judging it.'],
 ['If there is no struggle, there is no progress.','Frederick Douglass · West India Emancipation speech, 1857','Finish one piece of work you’ve been tempted to skip because it’s hard.'],
 ['A little learning is a dangerous thing.','Alexander Pope · An Essay on Criticism','Look up the strongest argument against one thing you think you know.'],
 ['There is nothing either good or bad, but thinking makes it so.','William Shakespeare · Hamlet','Rewrite one frustration as a plain fact, then choose your next move.'],
 ['Forever is composed of nows.','Emily Dickinson · poem 690','Do the next ordinary thing without reaching for your phone.'],
 ['Well done is better than well said.','Benjamin Franklin · Poor Richard’s Almanack','Finish one small promise you’ve made.'],
 ['The best way out is always through.','Robert Frost · A Servant to Servants','Give the problem you’ve avoided fifteen undistracted minutes.'],
 ['We are all in the gutter, but some of us are looking at the stars.','Oscar Wilde · Lady Windermere’s Fan','Name one thing that still excites you, then make time for it.'],
 ['To strive, to seek, to find, and not to yield.','Alfred, Lord Tennyson · Ulysses','Try one more approach to a problem before asking whether it’s worth keeping.'],
 ['No man is an island, entire of itself.','John Donne · Meditation XVII','Ask one person for help or offer them a specific hand.'],
 ['Dwell in possibility.','Emily Dickinson · I dwell in Possibility','Write down three possibilities before choosing the familiar one.'],
 ['He who has a why to live can bear almost any how.','Friedrich Nietzsche · Twilight of the Idols (translation varies)','Write down who or what benefits if you complete today’s hardest task.'],
 ['Our doubts are traitors, and make us lose the good we oft might win, by fearing to attempt.','William Shakespeare · Measure for Measure','Attempt one imperfect version before you talk yourself out of it.'],
 ['The only way to have a friend is to be one.','Ralph Waldo Emerson · Friendship','Check in on someone without needing anything from them.'],
];
export function dayIndex(now){return Math.round(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)}
function focusFor(now){const d=dayIndex(now);return {d,entry:entries[(d%entries.length+entries.length)%entries.length]}}
export function DailyFocus(){
 const [value,setValue]=useState(()=>focusFor(new Date())),[completed,setCompleted]=useState(()=>localStorage.getItem('groovy.focus.challenge-day'));
 useEffect(()=>{const refresh=()=>{const next=focusFor(new Date());setValue(v=>v.d===next.d?v:next)};const tick=setInterval(refresh,30000);document.addEventListener('visibilitychange',refresh);return()=>{clearInterval(tick);document.removeEventListener('visibilitychange',refresh)}},[]);
 const [quote,author,challenge]=value.entry,done=completed===String(value.d);
 return <section className="daily-focus" aria-label="Daily quote and challenge">
   <figure><blockquote>“{quote}”</blockquote><figcaption>{author}</figcaption></figure>
   <div className="focus-challenge"><small>Today’s challenge</small><p>{challenge}</p><button type="button" aria-pressed={done} onClick={()=>{const next=done?'':String(value.d);try{localStorage.setItem('groovy.focus.challenge-day',next)}catch{}setCompleted(next)}}>{done?'✓ Completed':'Mark complete'}</button></div>
 </section>
}
