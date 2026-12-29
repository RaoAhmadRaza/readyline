import { deriveProgress, PROGRESS_TTL_DAYS } from "@/lib/progress";
import { savedWork } from "./savedRow";

/** For the server page, right after the card: the same rules as SavedWork, run before the first paint. */
export const savedScript = (exams: string[]) =>
  `(function(card){try{var s=(${savedWork})(${JSON.stringify(exams)},function(k){return localStorage.getItem(k)},Date.now(),${PROGRESS_TTL_DAYS},${deriveProgress});` +
  `var e=card.querySelector("[data-login-saved]");if(!s||!e)return;e.querySelector("strong").textContent=s.title;` +
  `e.querySelector("p span").textContent=s.line;e.hidden=false}catch(x){}})(document.currentScript.previousElementSibling)`;
