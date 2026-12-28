/* The agent chat's texts taken out of the C# files that other pins hold as "the rest of the file = the base" by a SHA-256. Each text
 * is exact (a changed hook stays in and the reader's hash is red), and pins-ag1/a-cs holds the hooks at their places. Takes the raw
 * text (LF) or the text with its comments out. The switch of the phone's font stands last and goes first; then the texts of the switch of the message field, then those of the formatting
 * switch: the classes stand in the order look, formatting, field (pins-ag2/a-cs and pins-ag3/a-cs hold them). A class block is taken
 * out only while no other commented block stands behind it. Not a pin. */
const PUSH = 'SAgentChat.push(this, friend, ref agentPushed);';
const lastClass = (head) => new RegExp('\\n\\n {4}/\\* ' + head + '(?:(?!\\n\\n {4}/\\*)[\\s\\S])*?\\n {4}\\}(?=\\n\\}\\n$)');
const TEXTS = [
  /* the switch of the phone's font (look1): it stands behind them */
  ['            PhoneFontFlags.read();\n', ''], [',\n        ("phonefont", PhoneFontFlags.OnKey)', ''],
  [lastClass('One switch; OFF = Android\'s pages show Roboto'), ''],
  /* the switch of the message field */
  ['            AgentFieldFlags.read();\n', ''], [',\n        ("agentfield", AgentFieldFlags.OnKey)', ''],
  [lastClass('One switch; OFF = an agent chat has the message field'), ''],
  /* the formatting switch */
  ['            AgentFormatFlags.read();\n', ''], [',\n        ("agentformat", AgentFormatFlags.OnKey)', ''],
  [lastClass('One switch; OFF = an agent\'s answer is shown'), ''],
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
  [lastClass('One switch; OFF = no agent chat anywhere'), ''],
];
export const agentBack = (text) => TEXTS.reduce((t, [now, was]) => (typeof now === 'string' ? t.split(now).join(was) : t.replace(now, was)), text);
