/**
 * Marks <html data-rolando> while the page scrolls and for 300 ms after. The `:hover` rules wait for
 * the mark to go away (postcss-hover-parado.mjs), so cards passing under a parked mouse don't redraw.
 * Without a mouse (phone, tablet) it never turns on: there is no hover to hold.
 * Inlined in the HTML by the root layouts; plain text, depends on nothing.
 */
export const ROLANDO_SCRIPT = `(function(){var r=document.documentElement,t=0,m=matchMedia('(hover: hover) and (pointer: fine)');addEventListener('scroll',function(){if(!m.matches)return;if(t)clearTimeout(t);else r.setAttribute('data-rolando','');t=setTimeout(function(){t=0;r.removeAttribute('data-rolando')},300)},{passive:true,capture:true})})()`
