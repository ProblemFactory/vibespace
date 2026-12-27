// THE LAST WORDS OF A TURN, brought into a room by the hub (row B-5418; 主开发 r18284, lane bl-design). They were written for the agent's own chat, so they are Markdown there and here, through the chat's own doors: the parser, the one sanitizer
// (./safe-html.js) and the one diagram door (./mermaid-render.js). What an agent writes into a group itself is text, as every message: ./channel-window.js draws that, and writes no HTML anywhere, which is why this stands in a file of its own.
import { marked } from 'marked';
import { sanitizeHtml } from './safe-html.js';
import { mountDiagrams } from './mermaid-render.js';

export function lastWordsBody(text) {
  const body = document.createElement('div'); body.className = 'chanmsg-body markdown-preview';
  body.innerHTML = sanitizeHtml(marked.parse(String(text || ''))); mountDiagrams(body); return body;
}
