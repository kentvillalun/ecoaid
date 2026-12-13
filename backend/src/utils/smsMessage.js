
const LIMIT = 306; // 2 credits

const withPeriod = (text) => (".!?".includes(text.slice(-1)) ? text : `${text}.`);

// rounded down to 2 decimals, so a text never promises points the resident lacks
export const showPoints = (points) => Math.floor(points * 100 + 0.000001) / 100;

export const rewardMessage = ({ barangay, firstName, points, program, item, cost }) =>
  `Brgy. ${barangay}: Hi ${firstName}, you have ${points} pts in ${program}. ${item} costs ${cost} pts. Visit your barangay to claim it. Open EcoAid for details if you can.`;

export const announcementMessage = ({ barangay, title, content }) => {
  const body = content.replaceAll("\n", " ");
  const head = `Brgy. ${barangay}: ${withPeriod(title)} ${body}`;
  const full = `${withPeriod(head)} Open EcoAid for more if you can.`;

  if (full.length <= LIMIT) return full;

  const tail = "... Open EcoAid if you can, or visit your barangay for the rest.";
  const cut = head.slice(0, LIMIT - tail.length);
  const space = cut.lastIndexOf(" ");

  let kept = cut.slice(0, space > cut.length / 2 ? space : cut.length);

  // so the "..." of the tail doesn't follow a full stop or comma
  while (".,;:!? ".includes(kept.slice(-1))) kept = kept.slice(0, -1);

  return kept + tail;
};

// ñ is part of the basic SMS alphabet; emoji and curly quotes fit only 70 per credit
const isBasic = (char) => char.charCodeAt(0) < 128 || "ñÑ".includes(char);

export const smsCredits = (message) => {
  // a text that needs more than one part loses a few characters in each part
  const [single, part] = [...message].every(isBasic) ? [160, 153] : [70, 67];

  return message.length <= single ? 1 : Math.ceil(message.length / part);
};
