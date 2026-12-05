import React,{useState} from 'react';
import {tarotCards,shuffleTarot} from './tarot-deck.js';

const options=[['all','Full deck'],['major','Major Arcana'],['Wands','Wands'],['Cups','Cups'],['Swords','Swords'],['Pentacles','Pentacles']];
export function TarotNode({widget={},save=()=>{}}){
 const saved=options.some(([key])=>key===widget.tarotFilter)?widget.tarotFilter:'all';
 const [filter,setFilter]=useState(saved),[cards,setCards]=useState(()=>tarotCards(saved)),[position,setPos]=useState(0),[shuffled,setShuffled]=useState(false),[notice,setNotice]=useState('');
 const card=cards[position],count=cards.length;
 function choose(key){
  setFilter(key);setCards(tarotCards(key));setPos(0);setShuffled(false);save({tarotFilter:key});setNotice('');
 }
 function move(offset){
  setPos(i=>(i+offset+count)%count);setNotice('');
 }
 function shuffle(){
  const mix=shuffleTarot(cards);
  if(count>1&&mix[0].id===card.id)[mix[0],mix[1]]=[mix[1],mix[0]];
  setCards(mix);setPos(0);setShuffled(true);setNotice('Deck shuffled.');
 }
 const art='tarot/'+(card.major?card.id:card.suit.toLowerCase())+'.webp';
 return <section className="groovy-tarot" aria-label="Groovy Tarot" style={{'--tarot-accent':card.accent}} onKeyDown={e=>{
   if(e.target.closest('input,select,button,textarea'))return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();move(e.key==='ArrowLeft'?-1:1)}
  }}>
  <div className="tarot-deck-controls">
    <label><span>Deck</span><select aria-label="Choose tarot deck" value={filter} onChange={e=>choose(e.target.value)}>{options.map(([key,label])=><option value={key} key={key}>{label}</option>)}</select></label>
    <button type="button" className="tarot-shuffle" aria-label="Shuffle" onClick={shuffle}>⤨ Shuffle</button>
  </div>
  <div className="tarot-reading" key={card.id} tabIndex={0} aria-label={card.name+'. Use left and right arrow keys to browse.'}>
   <figure className="tarot-card">
    <div className="tarot-illustration"><img src={art} alt={card.major?'Illustration of '+card.name:card.suit+' suit artwork'}/>{!card.major&&<span className="tarot-rank" aria-hidden="true">{card.rank} {card.mark}</span>}</div>
    <figcaption>{card.name}</figcaption>
   </figure>
   <div className="tarot-copy">
    <span className="tarot-type">{card.type}{card.major?' · '+card.rank:' · '+card.suit}</span>
    <h3>{card.name}</h3>
    <p className="tarot-keywords">{card.keywords}</p>
    <div><h4>What it can mean</h4><p>{card.meaning}</p></div>
    <div className="tarot-prompt"><h4>Ask yourself</h4><p>{card.prompt}</p></div>
   </div>
  </div>
  <div className="tarot-nav"><button type="button" onClick={()=>move(-1)} aria-label="Previous tarot card">‹ Previous</button>
   <span><b>{position+1} / {count}</b><small>{shuffled?'Shuffled':'In order'}</small></span>
   <button type="button" onClick={()=>move(1)} aria-label="Next tarot card">Next ›</button></div>
  <div className="tarot-nav" role="group" aria-label="Browse tarot cards">
    <button type="button" aria-label="Previous card" onClick={()=>move(-1)}>‹ Previous</button>
    <span><b>{position+1} / {count}</b><small>{shuffled?'Shuffled':'Deck order'}</small></span>
    <button type="button" aria-label="Next card" onClick={()=>move(1)}>Next ›</button>
  </div>
  <small className="tarot-disclaimer">For reflection, not prediction.</small>
  <output className="sr-only" aria-live="polite">{notice} {card.name}, {card.type}. Card {position+1} of {count}.</output>
 </section>;
}
