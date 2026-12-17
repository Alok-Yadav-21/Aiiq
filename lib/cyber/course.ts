/**
 * Cyber Security Awareness course content (lessons, flashcards, activities).
 *
 * Safe to ship to the browser. Quiz questions and answers live server-side in
 * lib/cyber/quizzes.ts so they can't be read from the page bundle.
 * Level 1 is based on UK NCSC public guidance. Levels 2-5 live in
 * lib/cyber/modules/ and credit their sources per module (see lib/cyber/library.ts).
 */

import { LEVEL_2 } from './modules/level2'
import { LEVEL_3 } from './modules/level3'
import { LEVEL_4 } from './modules/level4'
import { LEVEL_5 } from './modules/level5'

export type LessonBlock =
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'tip'; text: string }
  | { type: 'example'; title: string; text: string }

export interface LessonSection {
  heading: string
  blocks: LessonBlock[]
}

export interface Flashcard {
  front: string
  back: string
}

export interface SafeOrUnsafeActivity {
  kind: 'safe-or-unsafe'
  title: string
  intro: string
  /** Button labels for [safe, unsafe]. Defaults to Safe / Unsafe. */
  labels?: [string, string]
  items: { situation: string; safe: boolean; explanation: string }[]
}

export interface PasswordLabActivity {
  kind: 'password-lab'
  title: string
  intro: string
}

export interface UrlInspectorActivity {
  kind: 'url-inspector'
  title: string
  intro: string
  rounds: { brand: string; prompt: string; options: string[]; correctIndex: number; explanation: string }[]
}

export interface OversharingHuntActivity {
  kind: 'oversharing-hunt'
  title: string
  intro: string
  profileName: string
  profileBio: string
  posts: { id: string; text: string; meta: string; risky: boolean; why: string }[]
}

/** Multiple-choice rounds built around a short scenario, log extract or code snippet. */
export interface ScenarioRoundsActivity {
  kind: 'scenarios'
  title: string
  intro: string
  rounds: { context: string; code?: string; prompt: string; options: string[]; correctIndex: number; explanation: string }[]
}

/** Tap the suspicious lines in a log, inbox or config file. */
export interface LogHuntActivity {
  kind: 'log-hunt'
  title: string
  intro: string
  source: string
  lines: { id: string; text: string; suspicious: boolean; why: string }[]
}

/** Hands-on cryptography: decode a Caesar cipher, see hashing and encoding in action. */
export interface CipherLabActivity {
  kind: 'cipher-lab'
  title: string
  intro: string
  caesar: { ciphertext: string; shift: number; plaintext: string }
}

export type Activity =
  | SafeOrUnsafeActivity
  | PasswordLabActivity
  | UrlInspectorActivity
  | OversharingHuntActivity
  | ScenarioRoundsActivity
  | LogHuntActivity
  | CipherLabActivity

export interface CyberModule {
  slug: string
  number: number
  level: number
  title: string
  summary: string
  minutes: number
  topic: string
  objectives: string[]
  sections: LessonSection[]
  takeaways: string[]
  flashcards: Flashcard[]
  activity: Activity
  badge: { name: string; description: string }
  sources: string[]
}

export const COURSE = {
  title: 'Cyber Security: from zero to defender',
  description:
    'A complete, free course in five levels: from staying safe online to web security, threat hunting, ethical hacking and careers. Each module has a lesson, flashcards, a hands-on activity, a quiz and an AI tutor. Content is our own writing, based on openly licensed sources that are credited in every module and in the free library.',
}

export const LEVELS = [
  { number: 1, title: 'Foundations', subtitle: 'Everyday safety', available: true },
  { number: 2, title: 'Recognising threats', subtitle: 'Spot the attack', available: true },
  { number: 3, title: 'Protecting and responding', subtitle: 'Take control', available: true },
  { number: 4, title: "Defender's toolkit", subtitle: 'Think like a defender', available: true },
  { number: 5, title: 'Professional practice', subtitle: 'Go pro', available: true },
]

/** Points for each step, awarded once per module. */
export const POINTS = { lesson: 10, flashcards: 5, activity: 20, quizPass: 50 } as const
export const QUIZ_PASS_MARK = 70

const LEVEL_1: CyberModule[] = [
  {
    slug: 'cyber-security-and-you',
    number: 1,
    level: 1,
    title: 'Cyber security and you',
    summary: 'Why students are targeted, what "secure" actually means, and the everyday threats you are most likely to meet.',
    minutes: 15,
    topic: 'Foundations',
    objectives: [
      'Explain why students and young adults are attractive targets for criminals',
      'Describe confidentiality, integrity and availability in plain words',
      'Name four common threat types you are likely to meet',
      'Apply the everyday habits that stop most attacks',
    ],
    sections: [
      {
        heading: 'Why would anyone target a student?',
        blocks: [
          { type: 'p', text: 'It is easy to think "I have nothing worth stealing". Criminals disagree. Most online crime is not personal: attackers send the same trick to thousands of people and profit from the few who fall for it. Students tick several boxes that make those tricks work.' },
          {
            type: 'list',
            items: [
              'New accounts everywhere: a student bank account, student finance, university email, accommodation portals and job sites, often all set up in the same few weeks.',
              'Money arrives in predictable lumps, such as loan instalments at the start of term, so a fake "payment problem" message feels believable.',
              'You search for jobs, internships and housing online, which is exactly where fake adverts live.',
              'You are active on social media, so a lot of personal detail is already public.',
              'Shared networks and devices in halls, libraries and cafés.',
              'Less experience of official letters, tax and banking, so it is harder to know what "normal" looks like.',
            ],
          },
          { type: 'example', title: 'Priya, first year', text: 'In her second week Priya got a text: "Your student finance payment could not be processed. Update your bank details within 24 hours to avoid delay." She had just applied and was waiting for her first payment, so it felt real. The link led to a copy of a login page. Timing, not technology, made the message convincing.' },
        ],
      },
      {
        heading: 'What "secure" actually means',
        blocks: [
          { type: 'p', text: 'Security professionals often describe the goal with three words, known as the CIA triad. You do not need the jargon, but the ideas help you see what an attack is trying to break.' },
          {
            type: 'list',
            items: [
              'Confidentiality: only the right people can see your information. A stolen password breaks confidentiality, because a stranger can now read your messages.',
              'Integrity: information has not been secretly changed. A scammer who alters the bank details on an invoice breaks integrity.',
              'Availability: you can get to your information when you need it. Ransomware that locks your laptop the night before a deadline breaks availability.',
            ],
          },
          { type: 'tip', text: 'Backups protect availability. If your coursework is saved in a cloud drive or on a second device, losing your laptop is an inconvenience, not a disaster.' },
        ],
      },
      {
        heading: 'The threats you are most likely to meet',
        blocks: [
          { type: 'p', text: 'You do not need to understand hacking to stay safe. The threats aimed at ordinary people are few, and they repeat.' },
          {
            type: 'list',
            items: [
              'Phishing: messages (email, text, social media or phone calls) that pretend to be someone you trust to get you to click, log in, pay or share a code.',
              'Scams: fake jobs, rental deposits, tickets, online shops and "easy money" offers designed to take your money or use your bank account.',
              'Account takeover: criminals log in as you, usually with a password stolen from another site you reused it on.',
              'Malware: harmful software, often hidden in cracked apps, fake updates or attachments, that steals data or locks your device.',
              'Oversharing and identity theft: details you post publicly are used to guess security answers or impersonate you.',
            ],
          },
        ],
      },
      {
        heading: 'Most attacks target people, not computers',
        blocks: [
          { type: 'p', text: 'It is usually far easier to trick a person than to break into a well-protected system. This is called social engineering. Almost every scam pulls one or more of the same levers on your emotions:' },
          {
            type: 'list',
            items: [
              'Urgency: "within 24 hours", "final warning", "your account will be closed".',
              'Authority: pretending to be your bank, the university, HMRC, the police or a manager.',
              'Fear: a fine, an arrest, a hacked account, a missed payment.',
              'Reward or curiosity: a refund, a prize, a well-paid job, "is this you in this video?".',
            ],
          },
          { type: 'tip', text: 'When a message makes you feel rushed, scared or excited, that feeling is your cue to slow down. Genuine organisations will not punish you for taking ten minutes to check.' },
          { type: 'example', title: 'Tom, second year', text: 'Tom used the same password for a gaming forum and his university email. The forum was breached, and weeks later someone logged into his email, reset his other passwords and messaged his friends asking for money. Nobody "hacked" Tom; they simply tried a password that had already leaked.' },
        ],
      },
      {
        heading: 'Habits that stop most attacks',
        blocks: [
          { type: 'p', text: 'The UK National Cyber Security Centre (NCSC) recommends a short list of actions that block the large majority of attacks on individuals. You will explore each one in later modules.' },
          {
            type: 'list',
            items: [
              'Use a strong, separate password for your email account, because email is the key that resets everything else.',
              'Create strong passwords using three random words.',
              'Save your passwords in your browser or a password manager so you do not need to remember them all.',
              'Turn on 2-step verification (2SV) for important accounts.',
              'Update your devices and apps when prompted.',
              'Back up your important data.',
            ],
          },
          { type: 'p', text: "Alongside these, one habit beats almost every scam: if a message asks you to act, check it through a channel you already trust. Open the official app, type the website address yourself, or call a number from the organisation's real website, never the one in the message." },
        ],
      },
    ],
    takeaways: [
      'Students are targeted because of timing, new accounts and public information, not because they are "important".',
      'Attacks try to break confidentiality, integrity or availability of your information.',
      'Phishing, scams, account takeover, malware and oversharing are the threats you will meet most.',
      'Urgency, authority, fear and reward are warning signs. Slow down and verify independently.',
      'A strong separate email password, 2SV, updates and backups block most attacks.',
    ],
    flashcards: [
      { front: 'What is phishing?', back: 'A message (email, text, call or DM) pretending to be someone trusted, designed to make you click, log in, pay or share information.' },
      { front: 'Confidentiality means…', back: 'Only the right people can see the information.' },
      { front: 'Integrity means…', back: 'Information has not been secretly changed, e.g. bank details on an invoice.' },
      { front: 'Availability means…', back: 'You can access your information when you need it. Ransomware attacks this.' },
      { front: 'What is social engineering?', back: 'Manipulating people, rather than computers, into giving access, money or information.' },
      { front: 'Four emotional levers scammers use', back: 'Urgency, authority, fear, and reward or curiosity.' },
      { front: 'Why is your email password the most important one?', back: 'Email can reset the passwords of almost every other account you own.' },
      { front: 'The safest way to check a suspicious message', back: 'Contact the organisation through a channel you already trust: its official app, or a website address you type yourself.' },
    ],
    activity: {
      kind: 'safe-or-unsafe',
      title: 'Safe or Unsafe? Warm-up',
      intro: 'Ten quick everyday decisions. For each one, decide whether it is safe or unsafe. There is no time limit; read the explanation after each answer.',
      items: [
        { situation: 'You get a text from "QuickPay Bank" saying your card is blocked, with a link to unblock it. You tap the link.', safe: false, explanation: 'Banks do not ask you to unblock cards through a text link. Open your banking app or call the number on the back of your card.' },
        { situation: 'Your laptop asks to install a system update tonight. You let it restart and install.', safe: true, explanation: 'Updates fix security holes that attackers actively use. Installing them promptly is one of the best protections you have.' },
        { situation: 'You use the same password for your university email and a music-streaming site, because it is easy to remember.', safe: false, explanation: 'If the music site is breached, criminals will try that password on your email. Every important account needs its own password.' },
        { situation: 'You turn on 2-step verification for your email account.', safe: true, explanation: '2SV means a stolen password alone is not enough to get into your account.' },
        { situation: 'A friend\'s account DMs you: "OMG is this you in this video??" with a link. You click to see.', safe: false, explanation: 'This is a classic message sent from hijacked accounts. Ask your friend through another channel before clicking anything.' },
        { situation: 'You save your coursework to a cloud drive as well as your laptop.', safe: true, explanation: 'A backup protects availability. If your laptop is lost or locked by ransomware, your work is safe.' },
        { situation: 'Someone in the library asks to borrow your unlocked laptop "for two minutes" to check an email.', safe: false, explanation: 'An unlocked device gives full access to your accounts. Offer to look something up for them instead, or lock your screen.' },
        { situation: 'An email from your "Head of Department" asks you to buy gift cards urgently and send the codes.', safe: false, explanation: 'Gift-card requests with urgency and authority are a well-known scam. Real staff will never ask this. Check with them directly.' },
        { situation: 'You let your browser save your passwords and use its suggested strong password for a new account.', safe: true, explanation: 'The NCSC recommends saving passwords in your browser. It makes long, unique passwords practical.' },
        { situation: 'A job advert offers £500 a week to "receive payments into your account and transfer them on". You apply.', safe: false, explanation: 'This is money-mule recruitment. Moving money for others is a crime, even if you did not know where it came from.' },
      ],
    },
    badge: { name: 'First Steps', description: 'Completed Module 1: Cyber security and you' },
    sources: [
      'NCSC – Cyber Aware: six actions to protect yourself online (ncsc.gov.uk)',
      'NCSC – Phishing: spot and report scam emails, texts, websites and calls',
    ],
  },
  {
    slug: 'passwords-and-account-security',
    number: 2,
    level: 1,
    title: 'Passwords and account security',
    summary: 'Build passwords that are strong and memorable, and understand why reusing one is the most common way accounts get taken over.',
    minutes: 20,
    topic: 'Passwords',
    objectives: [
      'Create a strong, memorable passphrase using three random words',
      'Explain why reusing a password is dangerous (credential stuffing)',
      'Describe how a password manager or browser can store passwords safely',
      'Know what to do when a service you use is breached',
    ],
    sections: [
      {
        heading: 'Why passwords still matter',
        blocks: [
          { type: 'p', text: 'Your password is often the only thing standing between a stranger and your messages, money and identity. Most account takeovers do not involve clever hacking. Criminals simply guess weak passwords, or use passwords that have already leaked from another website.' },
          { type: 'p', text: 'Your email account deserves special care. If someone controls your email, they can press "forgot password" on almost every other account you own and the reset link arrives in their hands.' },
        ],
      },
      {
        heading: 'Length beats complexity',
        blocks: [
          { type: 'p', text: 'For years people were told to make passwords like "P@ssw0rd!". These are hard for humans to remember but easy for computers to guess, because attackers know every common substitution (a → @, o → 0, adding "!" at the end).' },
          { type: 'p', text: 'What makes a password hard to crack is mostly length and unpredictability. The NCSC recommends combining three random words, for example "kettle orbit pickle". It is long, easy to picture and therefore easy to remember, and very slow to guess.' },
          {
            type: 'list',
            items: [
              'Choose words that are random, not a phrase or song lyric ("tobeornottobe" is in attackers\' lists).',
              'Avoid personal details: names, pets, birthdays, football teams and your course are often visible on social media.',
              'You can add numbers or symbols if a site insists, but the length is doing most of the work.',
            ],
          },
          { type: 'tip', text: 'Try it in the Password Strength Lab below: compare how long "P@ssw0rd!" and three random words would take to crack. Never type a password you actually use.' },
        ],
      },
      {
        heading: 'Password reuse and credential stuffing',
        blocks: [
          { type: 'p', text: 'Websites get breached all the time, and the stolen email-and-password lists are shared and sold. Attackers then run automated tools that try each leaked pair on hundreds of other sites: email, banking, shopping, social media. This is called credential stuffing.' },
          { type: 'p', text: 'It works because so many people reuse passwords. A strong password reused on ten sites is only as safe as the weakest of those ten sites.' },
          { type: 'example', title: 'Aisha, third year', text: 'Aisha used one "strong" password everywhere. A small recipe website she had joined years ago was breached. Within a week someone used the same password to log into her shopping account and order goods to a new address using her saved card. The recipe site was the weak link, not Aisha\'s password itself.' },
        ],
      },
      {
        heading: 'You are not meant to remember them all',
        blocks: [
          { type: 'p', text: 'Nobody can remember a unique, strong password for 50 accounts. The answer is to let software do it.' },
          {
            type: 'list',
            items: [
              'Browsers such as Chrome, Edge, Safari and Firefox can generate and save a strong password for each site and fill it in for you. The NCSC recommends this.',
              'A dedicated password manager app does the same across all your devices and can warn you about reused or leaked passwords.',
              'Protect whatever stores your passwords with a strong passphrase and 2-step verification. It becomes your "master key".',
            ],
          },
          { type: 'p', text: 'A sensible approach: remember three-random-word passwords for your email and your password manager or device, and let software generate everything else.' },
        ],
      },
      {
        heading: 'When a service is breached',
        blocks: [
          { type: 'p', text: 'Sooner or later a service you use will be breached. You can check whether your email address has appeared in known breaches using a reputable breach-alert service such as Have I Been Pwned, and many password managers warn you automatically.' },
          {
            type: 'list',
            items: [
              'Change the password for the breached account straight away.',
              'Change it anywhere else you used the same or a similar password.',
              'Turn on 2-step verification if you have not already.',
              'Watch for phishing that mentions the breach. Criminals use the news as a hook.',
            ],
          },
          { type: 'tip', text: 'A password ending in a new number each time ("Summer2024", "Summer2025") is not a new password. Attackers try those patterns first.' },
        ],
      },
    ],
    takeaways: [
      'Length and unpredictability make a password strong. Three random words are long and memorable.',
      'Never reuse passwords, especially your email password. Credential stuffing turns one breach into many.',
      'Let your browser or a password manager create and store unique passwords.',
      'Protect your email and password manager with a strong passphrase and 2-step verification.',
      'After a breach, change the password everywhere you used it.',
    ],
    flashcards: [
      { front: 'What does the NCSC recommend for creating a strong password?', back: 'Combine three random words, e.g. "kettle orbit pickle".' },
      { front: 'What is credential stuffing?', back: 'Automatically trying leaked email/password pairs from one breach on many other websites.' },
      { front: 'Why is "P@ssw0rd!" weak?', back: 'It is a common word with predictable substitutions that cracking tools try first.' },
      { front: 'Which account most needs a unique, strong password?', back: 'Your email, because it can reset all your other passwords.' },
      { front: 'Is it safe to save passwords in your browser?', back: 'Yes, the NCSC recommends it. Protect the device and account with a strong password and 2SV.' },
      { front: 'First step after a site you use is breached?', back: 'Change that password, then change it anywhere else you reused it.' },
      { front: 'Why avoid pet names and birthdays?', back: 'They are often visible on social media and easy for attackers to guess.' },
    ],
    activity: {
      kind: 'password-lab',
      title: 'Password Strength Lab',
      intro: 'Type made-up passwords and see roughly how long an attacker would need to crack them. Everything happens in your browser; nothing you type is stored or sent. Never type a password you really use.',
    },
    badge: { name: 'Lock Smith', description: 'Completed Module 2: Passwords and account security' },
    sources: [
      'NCSC – Three random words (ncsc.gov.uk)',
      'NCSC – Cyber Aware: use a strong and separate password for your email',
      'NCSC – Password managers: using browsers and apps to safely store your passwords',
    ],
  },
  {
    slug: 'fake-websites-and-links',
    number: 3,
    level: 1,
    title: 'Fake websites and dangerous links',
    summary: 'Read a web address like a professional, spot lookalike domains, and learn why the padlock does not mean a site is safe.',
    minutes: 20,
    topic: 'Links & websites',
    objectives: [
      'Read a URL and identify the real domain it belongs to',
      'Recognise lookalike-domain tricks such as misspellings and fake subdomains',
      'Explain why a padlock does not mean a website is trustworthy',
      'Spot at least three signs of a fake online shop',
    ],
    sections: [
      {
        heading: 'Anatomy of a web address',
        blocks: [
          { type: 'p', text: 'Every link you click is a web address (URL). Most of it can be decoration. Only one part tells you who really owns the site: the domain.' },
          { type: 'p', text: 'Take https://login.quickpaybank.co.uk/account/settings' },
          {
            type: 'list',
            items: [
              '"https://" is the scheme: how your browser talks to the site.',
              '"login." is a subdomain. The owner of the domain can create any subdomain they like.',
              '"quickpaybank.co.uk" is the registered domain. This is who you are actually dealing with.',
              '"/account/settings" is the path: a page on that site. Anyone can write anything here.',
            ],
          },
          { type: 'tip', text: 'Find the first single "/" after the "https://". The real domain is the part just before it, read from right to left: ".co.uk", then the name before it.' },
        ],
      },
      {
        heading: 'Lookalike tricks',
        blocks: [
          { type: 'p', text: 'Criminals register addresses that look right at a glance, especially on a small phone screen.' },
          {
            type: 'list',
            items: [
              'Misspellings and extra words: quickpay-bank.co, quickpaybank-secure.com, qiuckpaybank.co.uk.',
              'Swapped characters: "rn" for "m" (rnybank), "0" for "o", "1" or "I" for "l".',
              'The real name used as a subdomain: quickpaybank.co.uk.verify-account.net is owned by verify-account.net, not QuickPay.',
              'The real name in the path: secure-login.net/quickpaybank/ is still secure-login.net.',
              'Different endings: quickpaybank.co instead of quickpaybank.co.uk.',
              'Shortened links (bit.ly and similar) and QR codes hide the destination completely until you open them.',
            ],
          },
          { type: 'example', title: 'Leo, first year', text: 'Leo was sent a link to "claim" festival tickets: tickets-hub.co.uk.festival-resale.shop. On his phone he only saw "tickets-hub.co.uk…" and paid £140. The site was festival-resale.shop, set up two weeks earlier. The tickets never arrived.' },
        ],
      },
      {
        heading: 'The padlock does not mean "safe"',
        blocks: [
          { type: 'p', text: 'The padlock icon (and "https") means the connection between you and the website is encrypted, so nobody on the Wi-Fi can read what you send. It says nothing about who runs the site or whether they are honest.' },
          { type: 'p', text: 'Encryption certificates are free and automatic, so most phishing sites have a padlock too. A padlock on a fake site just means you are sending your password securely to a criminal.' },
        ],
      },
      {
        heading: 'Fake shops and ticket sites',
        blocks: [
          { type: 'p', text: 'Fake shops copy real ones, advertise heavily on social media, and disappear quickly. Common warning signs:' },
          {
            type: 'list',
            items: [
              'Prices that are far too good: designer trainers at 80% off, sold-out tickets at face value.',
              'Payment only by bank transfer, cryptocurrency or gift cards, all of which are very hard to get back.',
              'No real contact details, address or returns policy; or text copied from other sites.',
              'A very new domain, or a name that does not match the brand.',
              'Pressure: countdown timers, "only 2 left", "offer ends tonight".',
              'Reviews that are all perfect and recent, or bad reviews elsewhere when you search the shop name plus "scam".',
            ],
          },
          { type: 'tip', text: 'Paying by credit card gives you extra legal protection in the UK for purchases between £100 and £30,000. Bank transfers to strangers give you almost none.' },
        ],
      },
      {
        heading: 'Checking before you click',
        blocks: [
          {
            type: 'list',
            items: [
              'On a computer, hover over a link to preview where it really goes. On a phone, press and hold the link.',
              'For anything involving logins or money, do not use the link at all. Type the address yourself, use a bookmark, or open the official app.',
              'Search for a shop or ticket seller\'s name with "reviews" or "scam" before paying.',
              'Before scanning a QR code on a poster, parking meter or flyer, check it has not been stuck over the original, and check the address it opens.',
            ],
          },
          { type: 'p', text: 'Reporting helps take scams down. In the UK you can forward suspicious emails to report@phishing.gov.uk and suspicious texts to 7726. Scam websites can be reported to the NCSC through its website.' },
        ],
      },
    ],
    takeaways: [
      'The real domain is the part just before the first single "/". Everything else can be made up.',
      'Watch for misspellings, swapped characters, extra words and the real name hidden in a subdomain.',
      'A padlock means encrypted, not honest. Fake sites have padlocks too.',
      'Too-good prices, bank-transfer-only payment and pressure are signs of a fake shop.',
      'For logins and payments, go to the site yourself instead of following a link.',
    ],
    flashcards: [
      { front: 'Which part of a URL shows who owns the site?', back: 'The registered domain: the part just before the first single "/", e.g. quickpaybank.co.uk.' },
      { front: 'Who owns quickpaybank.co.uk.verify-account.net?', back: 'verify-account.net. "quickpaybank.co.uk" is just a subdomain they created.' },
      { front: 'What does the padlock icon mean?', back: 'The connection is encrypted. It does not mean the site is genuine or safe.' },
      { front: 'How do you preview a link on a phone?', back: 'Press and hold the link to see the full address before opening it.' },
      { front: 'Three signs of a fake shop', back: 'Prices too good to be true, bank-transfer-only payment, and no real contact details (also: pressure and new domains).' },
      { front: 'Where do you forward a suspicious text in the UK?', back: '7726 (spells "SPAM" on a keypad).' },
      { front: 'Where do you forward a suspicious email in the UK?', back: 'report@phishing.gov.uk' },
      { front: 'Why can QR codes be risky?', back: 'They hide the destination, and fake codes can be stuck over real ones on posters or parking meters.' },
    ],
    activity: {
      kind: 'url-inspector',
      title: 'URL Inspector',
      intro: 'Each round names a fictional organisation and shows four addresses. Pick the one that genuinely belongs to it. Remember: find the first single "/" and read the domain from right to left.',
      rounds: [
        {
          brand: 'QuickPay Bank (real site: quickpaybank.co.uk)',
          prompt: 'Which link really goes to QuickPay Bank?',
          options: [
            'https://quickpaybank.co.uk.secure-verify.net/login',
            'https://quickpay-bank.co/login',
            'https://online.quickpaybank.co.uk/login',
            'https://secure-login.net/quickpaybank.co.uk',
          ],
          correctIndex: 2,
          explanation: '"online." is a subdomain of quickpaybank.co.uk, so it belongs to the bank. The others belong to secure-verify.net, quickpay-bank.co and secure-login.net.',
        },
        {
          brand: 'Northgate University (real site: northgate.ac.uk)',
          prompt: 'Which is the genuine student portal?',
          options: [
            'https://northgate-ac-uk.com/portal',
            'https://portal.northgate.ac.uk/',
            'https://northgate.ac.uk-portal.info/',
            'https://nortgate.ac.uk/portal',
          ],
          correctIndex: 1,
          explanation: 'portal.northgate.ac.uk is a subdomain of northgate.ac.uk. "nortgate" is misspelt. The other two belong to northgate-ac-uk.com and uk-portal.info (read northgate.ac.uk-portal.info from the right: ".info", then "uk-portal").',
        },
        {
          brand: 'StreamBox (real site: streambox.com)',
          prompt: 'Your "subscription has failed". Which link is real?',
          options: [
            'https://streambox.com.billing-update.co/',
            'https://www.streambox.com/account/billing',
            'https://streambox-billing.com/account',
            'https://www.strearnbox.com/account/billing',
          ],
          correctIndex: 1,
          explanation: 'www.streambox.com is the real domain. "strearnbox" swaps "m" for "rn", and the other two are owned by billing-update.co and streambox-billing.com.',
        },
        {
          brand: 'ParcelGo delivery (real site: parcelgo.co.uk)',
          prompt: 'A text says a parcel is waiting for a £1.45 fee. Which address is genuine?',
          options: [
            'https://parcelgo.co.uk/track',
            'https://parcelgo-redelivery.co.uk/fee',
            'https://parcelgo.co.uk.redeliver.top/pay',
            'https://bit.ly/parcelgo-fee',
          ],
          correctIndex: 0,
          explanation: 'Only parcelgo.co.uk is the real domain. Small "redelivery fees" are a very common text scam, and short links hide their destination entirely.',
        },
        {
          brand: 'Campus Lettings (real site: campuslettings.co.uk)',
          prompt: 'Which link should you trust to pay a holding deposit?',
          options: [
            'https://campuslettings.co.uk.deposits-secure.com/',
            'https://campus-lettings.co.uk/deposit',
            "None of these: pay only after viewing, through the agent's verified office details",
            'https://campuslettings.co.uk.pay/deposit',
          ],
          correctIndex: 2,
          explanation: 'None of the links is the real domain, and rental deposit scams are common. Never pay before viewing a property, and check the agent through details you find yourself.',
        },
      ],
    },
    badge: { name: 'Link Checker', description: 'Completed Module 3: Fake websites and dangerous links' },
    sources: [
      'NCSC – Phishing: spot and report scam emails, texts, websites and calls',
      'NCSC – Shopping online securely',
    ],
  },
  {
    slug: 'privacy-and-digital-footprint',
    number: 4,
    level: 1,
    title: 'Privacy and your digital footprint',
    summary: 'See your online life the way an attacker does, and tighten the settings that give away more than you think.',
    minutes: 18,
    topic: 'Privacy',
    objectives: [
      'Explain what a digital footprint is and how attackers use it',
      'Identify personal details that could be used against you',
      'Review and tighten social media privacy settings',
      'Decide which app permissions an app genuinely needs',
    ],
    sections: [
      {
        heading: 'Your digital footprint',
        blocks: [
          { type: 'p', text: 'Your digital footprint is everything about you that can be found online. Some of it you create on purpose (posts, photos, profiles, comments). Some is created about you (tags by friends, data collected by apps, old accounts you forgot about).' },
          { type: 'p', text: 'Individually, most details look harmless. Together they let a stranger answer security questions, write a convincing scam message that mentions your course and city, or work out when your room will be empty.' },
          { type: 'tip', text: 'Search your own full name, username and email address in a search engine. What a stranger can find in five minutes is your starting point.' },
        ],
      },
      {
        heading: 'What attackers look for',
        blocks: [
          {
            type: 'list',
            items: [
              "Answers to security questions: date of birth, first pet, first school, mother's maiden name, first car, home town.",
              'Material for convincing phishing: your university, course, part-time job, bank, recent purchases.',
              'Location and routine: where you live, your gym times, "away for two weeks!" posts.',
              'Documents in photos: boarding passes, new bank cards, student ID cards, letters with your address. Barcodes on boarding passes can reveal booking details.',
              'Who you know: friends and family names make impersonation easier ("Hi Mum, I\'ve got a new number…").',
            ],
          },
          { type: 'example', title: 'Sam, second year', text: 'Sam posted "Happy 20th birthday to me 🎉" and, a week earlier, a photo captioned "Missing my dog Biscuit back home in Leeds". An attacker used his date of birth, pet name and home town to pass the security questions on an old email account, then reset his social media passwords from there.' },
        ],
      },
      {
        heading: 'Tightening social media',
        blocks: [
          { type: 'p', text: 'Every major platform has privacy controls, but defaults are usually set to share more, not less. Spend ten minutes on each account you use:' },
          {
            type: 'list',
            items: [
              'Make your account private, or limit who can see posts, stories and your friends or followers list.',
              'Turn on review for tags, so others cannot attach your name to posts without approval.',
              'Remove your phone number, email, birthday and home town from your public profile.',
              'Limit old posts: most platforms let you change the audience of past posts in bulk.',
              'Check which other apps and games are connected to your social login, and remove ones you no longer use.',
            ],
          },
          { type: 'tip', text: 'Treat security questions like passwords. You do not have to give the true answer; give a memorable false one and save it in your password manager.' },
        ],
      },
      {
        heading: 'App permissions and location',
        blocks: [
          { type: 'p', text: 'Apps ask for access to your location, contacts, camera, microphone and photos. Some need it (a map needs location); many do not (a torch app does not need your contacts).' },
          {
            type: 'list',
            items: [
              'Ask "does this feature need this?" before allowing a permission.',
              'Prefer "Only while using the app" for location, and "Selected photos" instead of the whole library.',
              'Review permissions every few months in your phone settings, and delete apps you no longer use.',
              'Turn off live location sharing when you do not need it, and be careful with "check-ins" at your home or halls.',
              'Photos can contain location data (metadata). Many platforms remove it, but messaging and file-sharing services may not.',
            ],
          },
        ],
      },
      {
        heading: 'Think before you post',
        blocks: [
          { type: 'p', text: 'A quick test before posting: "Would I be comfortable with a stranger, a future employer and a scammer all seeing this?" Post holiday photos after you get back, crop out documents and addresses, and keep birthdays to friends-only.' },
          { type: 'p', text: 'You do not need to disappear from the internet. The goal is to make yourself a harder, less rewarding target than the next person.' },
        ],
      },
    ],
    takeaways: [
      'Small, harmless-looking details combine into a profile attackers can use.',
      'Birthdays, pet names, schools and home towns are common security-question answers. Keep them private.',
      'Never post photos of boarding passes, bank cards, ID or letters with your address.',
      'Make accounts private, review tags and restrict old posts.',
      'Grant app permissions only when a feature genuinely needs them.',
    ],
    flashcards: [
      { front: 'What is a digital footprint?', back: 'Everything about you that can be found online, both what you post and what others or apps record about you.' },
      { front: "Why is a pet's name risky to post?", back: 'It is a common security-question answer.' },
      { front: 'Why not post a boarding pass photo?', back: 'The barcode and booking reference can reveal personal details and let someone manage your booking.' },
      { front: 'Safer way to answer security questions?', back: 'Use a memorable false answer and store it in your password manager.' },
      { front: 'Best location permission setting for most apps', back: '"Only while using the app", or none if the feature does not need it.' },
      { front: 'When should you post holiday photos?', back: 'After you return, so you do not advertise that your home is empty.' },
      { front: 'What is photo metadata?', back: 'Hidden information in a photo file, which can include where and when it was taken.' },
    ],
    activity: {
      kind: 'oversharing-hunt',
      title: 'Oversharing Hunt',
      intro: 'Below is the public profile of Jess, a fictional student. Tap every post that gives away something an attacker could use. Leave the harmless ones. Then check your answers.',
      profileName: 'Jess Carter',
      profileBio: 'BA Graphic Design @ Northgate Uni 🎨 | Coffee addict | London',
      posts: [
        { id: 'p1', text: "Can't believe I'm 21 today!! 🎂 Born 14 March and still feel 12 lol", meta: '14 Mar · Public', risky: true, why: 'Full date of birth is used to verify identity and answer security questions.' },
        { id: 'p2', text: 'Best sunset over the river tonight 🌅', meta: '2 Mar · Public', risky: false, why: 'A general scenic photo with no personal details is low risk.' },
        { id: 'p3', text: 'Finally got my new QuickPay card!! [photo of the card, front and back]', meta: '27 Feb · Public', risky: true, why: 'Card number, expiry and security code in a photo can be used for fraud immediately.' },
        { id: 'p4', text: 'Off to Spain for 2 weeks tomorrow!! House is all yours, burglars 😂 ✈️', meta: '20 Feb · Public', risky: true, why: 'Announces that the home will be empty, and when.' },
        { id: 'p5', text: 'Rewatching my all-time fave film for the 10th time 🍿', meta: '18 Feb · Public', risky: false, why: 'A favourite film is low risk on its own (unless you used it as a security answer).' },
        { id: 'p6', text: 'RIP Pickles, best first pet a girl could have 🐹💔', meta: '10 Feb · Public', risky: true, why: '"First pet\'s name" is one of the most common security questions.' },
        { id: 'p7', text: 'New flat keys 🔑 [photo of front door showing "Flat 3, 18 Elm Road" and the street sign]', meta: '1 Feb · Public', risky: true, why: 'Reveals her home address, which is useful for identity fraud and physical risk.' },
        { id: 'p8', text: 'Tried a new pasta recipe and it actually worked 🍝', meta: '28 Jan · Public', risky: false, why: 'Everyday content with no identifying details.' },
        { id: 'p9', text: "Throwback to Year 11 at St Mary's High, class of 2020 🎓", meta: '20 Jan · Public', risky: true, why: 'School name and year help answer security questions and confirm her age.' },
        { id: 'p10', text: 'Anyone else stressed about the design brief due Friday? 😩', meta: '15 Jan · Friends', risky: false, why: 'Shared with friends only and contains nothing an attacker could use.' },
      ],
    },
    badge: { name: 'Privacy Guard', description: 'Completed Module 4: Privacy and your digital footprint' },
    sources: [
      'NCSC – Social media: how to use it safely (ncsc.gov.uk)',
      'NCSC – Securing your devices',
    ],
  },
]

export const MODULES: CyberModule[] = [...LEVEL_1, ...LEVEL_2, ...LEVEL_3, ...LEVEL_4, ...LEVEL_5]

export function getModule(slug: string): CyberModule | undefined {
  return MODULES.find((m) => m.slug === slug)
}

export function getPreviousModule(slug: string): CyberModule | undefined {
  const i = MODULES.findIndex((m) => m.slug === slug)
  return i > 0 ? MODULES[i - 1] : undefined
}

/** First module of each level is always open, so experienced learners can jump ahead. */
export function isLevelStart(slug: string): boolean {
  const m = getModule(slug)
  return !!m && MODULES.find((x) => x.level === m.level)?.slug === slug
}
