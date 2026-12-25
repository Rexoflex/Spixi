/* The agent chat's texts taken out of the C# files that other pins hold as "the rest of the file = the base" by a SHA-256. Each text
 * is exact (a changed hook stays in and the reader's hash is red), and pins-ag1/a-cs holds the hooks at their places. Takes the raw
 * text (LF) or the text with its comments out. Not a pin. */
const PUSH = 'SAgentChat.push(this, friend, ref agentPushed);';
const TEXTS = [
  /* the pages */
  ['            ' + PUSH + '\n', '\n'], [' ' + PUSH, ''],
  ['SAgentChat.onVerb(current_url, this, friend, ref agentPushed)) { } else if (', ''],
  [/ private string agentPushed = AgentChatRules\.(?:Chat|Info)Unsent;(?: {3}\/\/ the last setAgentChat of this document)?/, ''],
  [/ agentPushed = AgentChatRules\.(?:Chat|Info)Unsent;/, ''],
  /* the removals and the chats rows */
  [/SChatPrefs\.forgetAgent\((?:friend|group)\.walletAddress\??\.ToString\(\)\); /g, ''],
  ['SAgentChat.noteRow(friend, fmh.walletAddress); SAgentChat.sendUiCommand(this, "addChat"', 'Utils.sendUiCommand(this, "addChat"'],
  [' SAgentChat.noteRow(friend, helper_msg.walletAddress);', ''], [' SAgentChat.extendRow(chatsBatch, helper_msg.walletAddress);', ''], ['SAgentChat.tickRows(); ', ''],
  /* the switch */
  ['            AgentLookFlags.read();\n', ''], [',\n        ("agentlook", AgentLookFlags.OnKey)', ''],
  [/\n\n {4}\/\* One switch; OFF = no agent chat anywhere[\s\S]*?\n {4}\}(?=\n\}\n$)/, ''],
];
export const agentBack = (text) => TEXTS.reduce((t, [now, was]) => (typeof now === 'string' ? t.split(now).join(was) : t.replace(now, was)), text);
