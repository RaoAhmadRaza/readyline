// Runs inline right after the cards, before first paint: marks each card with this device's check state
// and writes the numbers into its chip, so the chip never pops in or shifts anything.
// Same storage key and rules as the exam page (screen 2, components/exam/deviceState.ts). Once that is merged,
// import storageKey from there and keep the rules in one place.

export const progressScript =
  `(function(grid){grid.querySelectorAll("[data-exam]").forEach(function(card){var n="none",c;` +
  `try{c=JSON.parse(localStorage.getItem("rl:exam:"+card.getAttribute("data-exam"))).check;` +
  `var ok=function(x){return typeof x==="number"&&x%1===0&&x>=0&&x<=10};` +
  `if(c&&c.status==="finished"&&ok(c.score))n="check-finished";` +
  `else if(c&&c.status==="in_progress"&&ok(c.answered))n="check-progress"}catch(e){}` +
  `card.setAttribute("data-rl-state",n);` +
  `var put=function(k,v){var el=card.querySelector('[data-rl="'+k+'"]');if(el)el.textContent=String(v)};` +
  `if(n==="check-finished")put("score",c.score);` +
  `if(n==="check-progress")put("question",Math.min(c.answered+1,10))})})(document.currentScript.previousElementSibling)`;
