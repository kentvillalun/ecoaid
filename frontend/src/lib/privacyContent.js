export const PRIVACY = {
  title: "EcoAid Privacy Policy",
  subtitle: "Please review before continuing",
  lastUpdated: "December 13, 2026",
  intro:
    "This policy explains what personal information EcoAid collects, why, who can see it, and what choices you have. It follows the Data Privacy Act of 2012 (Republic Act No. 10173).",
  sections: [
    {
      heading: "1. Who is responsible",
      blocks: [
        {
          type: "p",
          text: "EcoAid is operated for your barangay by its barangay administrators, with the EcoAid system administrators running the platform. For questions or requests about your data, contact your barangay administrators.",
        },
      ],
    },
    {
      heading: "2. What we collect",
      blocks: [
        {
          type: "ul",
          items: [
            "About you: first, middle and last name, mobile number, address, and purok or sitio.",
            "Your account: username (for staff), role, whether your account is verified, when you accepted the terms, and your password, which is stored only as a scrambled hash and cannot be read by anyone.",
            "Your activity: your contribution and pickup requests, redemption and reward records, points, notifications, and when you last read announcements.",
            "Photos: pictures of recyclable materials you submit with a request.",
            "Staff: who deactivated or reactivated an account.",
          ],
        },
        {
          type: "p",
          text: "We do not collect your location, contacts, or anything from your phone beyond what you type or upload.",
        },
      ],
    },
    {
      heading: "3. Why we collect it",
      blocks: [
        {
          type: "ul",
          items: [
            "To run your account and verify who you are.",
            "To record contributions, compute points, and manage rewards, collections, inventory and reports.",
            "To send you codes, notifications and announcements.",
            "For academic research about the system, using records that do not identify you.",
          ],
        },
      ],
    },
    {
      heading: "4. Who can see it",
      blocks: [
        {
          type: "ul",
          items: [
            "Barangay staff of your own barangay can see your records, according to their role (Captain, Secretary, Treasurer, SK, Collector).",
            "The EcoAid system administrators can see account setup details to manage barangays and staff.",
            "Other residents can see only your name and rank on leaderboards.",
            "We do not sell your information or use it for advertising.",
          ],
        },
      ],
    },
    {
      heading: "5. Services that handle data for us",
      blocks: [
        {
          type: "ul",
          items: [
            "Cloudinary stores photos and barangay logos you upload.",
            "Anthropic (Claude) receives the photo you submit so it can suggest what material it shows. It is used for nothing else.",
            "Semaphore delivers one-time codes and barangay notices to your mobile number by SMS. Notices are announcements and rewards you can claim; a reward notice includes your first name and points. These notices cannot be turned off in the app; ask your barangay if you have concerns.",
            "Hosting and database providers store the system and its data.",
          ],
        },
        {
          type: "p",
          text: "These services only receive what they need for their task.",
        },
      ],
    },
    {
      heading: "6. What stays on your device",
      blocks: [
        {
          type: "p",
          text: "EcoAid keeps a login cookie so you stay signed in, and small settings such as your Light or Dark choice and whether you have seen the introduction. We do not use advertising or tracking cookies.",
        },
      ],
    },
    {
      heading: "7. How long we keep it, and your rights",
      blocks: [
        {
          type: "p",
          text: "We keep your records while your account exists. You may ask your barangay administrators to see, correct or delete your information, or to object to its use, and we will respond within a reasonable time. Some records may be kept in anonymized form for reports and research.",
        },
      ],
    },
    {
      heading: "8. Security",
      blocks: [
        {
          type: "p",
          text: "Passwords are hashed, sessions use secure cookies, and barangay staff can only reach their own barangay's records. No system is perfectly secure, so please keep your password private and tell us if you suspect misuse.",
        },
      ],
    },
    {
      heading: "9. Changes",
      blocks: [
        {
          type: "p",
          text: 'We may update this policy. The "last updated" date shows the current version, and we will inform users of significant changes when necessary.',
        },
      ],
    },
  ],
};
