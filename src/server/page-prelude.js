'use strict';
/** A FIRST SCRIPT FOR A PAGE THAT WE HAND OUT, one constant text: the published pages (src/server/published-pages.js) and the sealed pages of a
 *  port (src/server/proxy-pass.js) put it before the page's own. Loads nothing. */
// COMPAT PRELUDE (2.366.1) — two browser capabilities a hosted page cannot
// assume, both measured against a real canvas on a real LAN address:
//
// 1. crypto.randomUUID EXISTS ONLY IN A SECURE CONTEXT. VibeSpace is normally
//    reached over plain http on a hostname/LAN IP/Tailscale address, which is
//    NOT potentially-trustworthy — so randomUUID is undefined there, and the
//    canvas editor (which mints ids with it) hangs every artboard on
//    "Loading artboard…" forever. It worked only over 127.0.0.1, which Chrome
//    treats as trustworthy — which is exactly why testing on loopback proved
//    nothing (owner: "你用的是你发给我的链接访问的吗？"). getRandomValues has no
//    such gate, so the polyfill is a real v4 UUID, not a Math.random stand-in.
// 2. An opaque-origin document (our sandbox CSP) THROWS on localStorage /
//    sessionStorage access. The editor reads UI prefs during render, so every
//    boot logged a SecurityError storm. Hosted pages are view-only, so an
//    in-memory store is the honest equivalent.
//
// Injected at serve time — the stored snapshot stays byte-faithful — and only
// where the capability is genuinely missing, so a page opened over https (or
// on loopback) still uses the browser's own implementations.
const COMPAT_PRELUDE = `<script>(function(){function mk(){var m={};return{getItem:function(k){return Object.prototype.hasOwnProperty.call(m,String(k))?m[String(k)]:null},setItem:function(k,v){m[String(k)]=String(v)},removeItem:function(k){delete m[String(k)]},clear:function(){m={}},key:function(i){var ks=Object.keys(m);return i<ks.length?ks[i]:null},get length(){return Object.keys(m).length}}}['localStorage','sessionStorage'].forEach(function(n){var ok=false;try{window[n].getItem('__vs');ok=true}catch(e){}if(!ok){try{Object.defineProperty(window,n,{value:mk(),configurable:true})}catch(e){}}});try{if(window.crypto&&typeof crypto.getRandomValues==='function'&&typeof crypto.randomUUID!=='function'){var g=function(){var b=new Uint8Array(16);crypto.getRandomValues(b);b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;var h=[];for(var i=0;i<16;i++){h.push((b[i]+256).toString(16).slice(1))}return h[0]+h[1]+h[2]+h[3]+'-'+h[4]+h[5]+'-'+h[6]+h[7]+'-'+h[8]+h[9]+'-'+h[10]+h[11]+h[12]+h[13]+h[14]+h[15]};Object.defineProperty(crypto,'randomUUID',{value:g,configurable:true,writable:true})}}catch(e){}})();</script>`;

module.exports = { COMPAT_PRELUDE };
