// All text and image paths of the landing page.
// The pictures are in public/landing.

export const HERO_TEXT =
  "Ecoaid is a barangay recycling system. Request a pickup from your phone, track every kilo you contribute, and trade your recyclables for rewards in barangay programs.";

// Where a barangay that wants to use Ecoaid can write
export const CONTACT_EMAIL = "villalunkent03@gmail.com";

// "/#" so they also work from the Terms and Privacy pages
export const NAV_LINKS = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "For residents", href: "/#for-residents" },
  { label: "For the barangay", href: "/#for-barangay" },
  { label: "FAQ", href: "/#faq" },
];

// 900 x 1951 app screenshots, the caption is already in the picture
export const SCREENSHOTS = [
  {
    title: "Your points, at a glance",
    image: "/landing/shot-your-points.webp",
  },
  {
    title: "Snap to identify",
    image: "/landing/shot-snap-to-identify.webp",
  },
  {
    title: "Request a pickup",
    image: "/landing/shot-request-a-pickup.webp",
  },
  {
    title: "Redeem rewards",
    image: "/landing/shot-redeem-rewards.webp",
  },
  {
    title: "See the standings",
    image: "/landing/shot-see-the-standings.webp",
  },
  {
    title: "Barangay updates",
    image: "/landing/shot-barangay-updates.webp",
  },
  {
    title: "Your barangay, on one page",
    image: "/landing/shot-barangay-dashboard.webp",
  },
  {
    title: "Run barangay programs",
    image: "/landing/shot-barangay-redemption.webp",
  },
  {
    title: "Track barangay funds",
    image: "/landing/shot-barangay-funds.webp",
  },
  {
    title: "Barangay reports",
    image: "/landing/shot-barangay-reports.webp",
  },
];

export const TAGLINE = [
  "Your plastic, paper and metal",
  "still have value.",
  "Dalhin mo sa barangay.",
];

// isGreen: the big card. dot: the color of that request status in the app
export const STEPS = [
  {
    title: "Sign up",
    text: "Create your account and register with your mobile number.",
    tags: [{ label: "Your name" }, { label: "Mobile number" }, { label: "Barangay" }],
  },
  {
    title: "Request a pickup",
    text: "Snap a photo and our collectors will pick it up.",
    tags: [
      { label: "Pending", dot: "bg-warning" },
      { label: "Approved", dot: "bg-info" },
      { label: "In Progress", dot: "bg-in-progress" },
      { label: "Collected", dot: "bg-success" },
    ],
    isGreen: true,
    image: "/landing/phone-requests.webp",
  },
  {
    title: "Join a program",
    text: "Bring recyclables to a barangay program to earn points.",
    tags: [
      { label: "Plastics" },
      { label: "Paper" },
      { label: "Metals" },
      { label: "Glass" },
    ],
  },
  {
    title: "Claim rewards",
    text: "Trade your program points for rice, supplies or cash.",
    tags: [{ label: "Rice" }, { label: "Supplies" }, { label: "Cash" }],
  },
];

export const SIDES = [
  {
    id: "for-residents",
    tab: "For residents",
    heading: "Your recycling, on your phone",
    bullets: [
      "See your points for each program",
      "Request a pickup and follow its status",
      "Check which materials are accepted",
      "Read barangay announcements",
    ],
  },
  {
    id: "for-barangay",
    tab: "For the barangay",
    heading: "The barangay sees every kilo",
    bullets: [
      "Collection records and material inventory",
      "Redemption and reward stock",
      "Junkshop sales and program funds",
      "Reports that export to Excel",
    ],
  },
];

// isWide: the card takes both columns. Keep the other cards an even number.
export const FAQ = [
  {
    question: "How do I create an account?",
    answer:
      "Tap Create your account, fill in your details, then enter the code sent to your phone by SMS.",
  },
  {
    question: "Do I need to download an app?",
    answer:
      "No. Ecoaid opens in your browser. You can also add it to your home screen.",
  },
  {
    question: "What can I bring?",
    isWide: true,
    answer:
      "Metals: aluminum cans, tin cans, steel and iron scraps, lata and scrap metal. Paper: newspaper and cardboard. Plastics: PET bottles, plastic bags and hard plastics. Glass: gin, round, ketchup and long neck liquor bottles. Each barangay program accepts specific materials, so check the program first.",
  },
  {
    question: "When is collection day?",
    answer:
      "Your barangay sets the redemption days for its programs. For pickups, send a pickup request in the app and your barangay will pick it up.",
  },
  {
    question: "How do I check my points?",
    answer: "Sign in. Your points are on your home screen.",
  },
  {
    question: "What can I get for my points?",
    answer:
      "It depends on your barangay's programs. Rewards fall under categories such as goods, school supplies, medicine and services. Some programs pay cash.",
  },
  {
    question: "Can I use it on a computer?",
    answer: "The resident pages are made for phones and tablets.",
  },
  {
    question: "How can our barangay use Ecoaid?",
    isWide: true,
    answer: `Email us at ${CONTACT_EMAIL}. We will show you how it works, then set up your barangay, sitios and staff accounts.`,
  },
];
