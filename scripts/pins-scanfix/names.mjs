/* The names and the addresses of the pins. NOT a pin module. The addresses are made up: the shape of an address, no account. */
import { readFileSync } from 'node:fs';
/* the texts with signs stand one time, in the test of the C# rule: both rules run on the same ones */
const CS = readFileSync(new URL('../csh/ScanfixTests.cs', import.meta.url), 'utf8');
const listOf = (name) => [...new RegExp(name + ' =\\s*\\{([\\s\\S]*?)\\n    \\};').exec(CS)[1].matchAll(/^\s*("(?:[^"\\]|\\u[0-9A-F]{4})*"),$/gm)].map((m) => JSON.parse(m[1]));
export const SIGNED_NAMES = listOf('SIGNED_NAMES'), SIGNED_ADDRESSES = listOf('SIGNED_ADDRESSES');
export const A48 = '1BvNvvJTfDNhx8pDJfTZFjSVLnwFsWtWCH4bDZLRoMFtxSJR', A49 = '16LUmwUnU9M4Wn92nrvCStj83LDCRwvAaSio6Xtb3yvqqqCCz', A65 = '4rNvvJTfDNhx8pDJfTZFjSVLnwFsWtWCH4bDZLRoMFtxSJRfnKZqfg5Q8V5YqWzLm';
export const OWN = '3MWWFvdqDrTDwBFYzpaVCbVuQvQStCM7tRNkpdkZFFNP5UEtQBqV7ydVctCSXvWzS';
/* a name that a person can have: nothing about it changes, in no place */
export const NORMAL = ['Ana', 'Mia Novak', 'Žiga Čuček', 'Дмитрий Иванов', 'Ελένη', '王小明', 'さくら', '김민준', 'محمد علي', 'שרה לוי', 'अनिता', 'สมชาย', 'Nguyễn Thị Hương', 'İpek', 'ß', 'Jean-Luc O’Neil', 'a.b_c', 'DJ 4711', '4711', '1234567890', 'x', 'xX_Gamer2026_Xx',
  '🦊', 'Weekend in Bled 🏔️', '👨‍👩‍👧', '❤️', '🏴󠁧󠁢󠁳󠁣󠁴󠁿 Fan', 'می‌شود', 'क्‍ष', 'SuperNiceNickname2fromMeAgain5', 'Kn1ghtOfTheEastAndTheWestAndTheSouth9ab', '1BvN 8pDJ', 'Mia (' + 'office' + ')',
  'Anna Maria Johanna van der Westhuizen 123', 'Wolfeschlegelsteinhausenbergerdorff 7', 'the_name_with_forty_signs_and_underscor1', 'O0lI'.repeat(12), 'A name of more than sixty characters with 2 digits and many words in it', '<b>Bob</b>', '$& {name} {0}', 'Mia ' + A65, 'a-b.c_d@e!', '#1 fan', 'Ann (2)', ' Bob ',
  'johannes.sebastian.baumgartner@universitaet-frankfurt.de', 'Anna-Katharina-Johanna-Sophie-Margarethe-Brandt', 'the_best_fan_of_the_best_team_in_the_west_since_1987', 'github.com/fair-trade-coffee-berries-and-more-stuff'];
/* what may not stand as a name: nothing to see, the contact's own address, an address of somebody else */
export const NO_NAME = [A48, A49, A65, 'x' + A65, 'x' + A48, ' ' + A65 + ' ', A65.slice(0, 20) + '\u200B' + A65.slice(20), '\u202E' + A49 + '\u202C', A48.slice(0, 9) + '\u00AD' + A48.slice(9), '\u2066' + A65, A65 + '\uFE0F', A65.replace(/\d/g, 'K'), OWN, 'x' + OWN, A65 + '.', '"' + A49 + '"', '🦊' + A65, A65.slice(0, 30) + '\uE000' + A65.slice(30), A65.slice(0, 6) + '\u0301' + A65.slice(6), A65.slice(0, 30) + '\u200A' + A65.slice(30), '', ' ', '\u200B\u2060', '\u2800', '\u3164'];
