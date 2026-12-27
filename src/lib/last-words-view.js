// THE LAST WORDS OF A TURN, brought into a room by the hub (row B-5418; 主开发 r18284, lane bl-design). They were written for the agent's own chat, so they are Markdown there and here, through the chat's own doors: the parser, the one sanitizer
// (./safe-html.js) and the one diagram door (./mermaid-render.js). What an agent writes into a group itself is text, as every message: ./channel-window.js draws that, and writes no HTML anywhere, which is why this stands in a file of its own.
import { marked } from 'marked';
import { sanitizeHtml } from './safe-html.js';
import { mountDiagrams } from './mermaid-render.js';

export function lastWordsBody(text) {
  const body = document.createElement('div'); body.className = 'chanmsg-body chat-text last-words';   // (the chat's own rules for text: public/chat.css, where .last-words stands beside each)
  body.innerHTML = sanitizeHtml(marked.parse(String(text || '')));
  for (const x of body.querySelectorAll('table')) { const wrap = document.createElement('div'); wrap.className = 'chat-table-wrap'; x.replaceWith(wrap); wrap.appendChild(x); }   // (a wide one is moved inside its own frame, never the list)
  mountDiagrams(body); return body;
}
