import type { CyberModule } from '../course'

/** Level 3: Protecting and responding. */
export const LEVEL_3: CyberModule[] = [
  {
    slug: 'cryptography-essentials',
    number: 9,
    level: 3,
    title: 'Cryptography essentials',
    summary: 'Encryption, hashing, salting, digital signatures and certificates explained without maths, plus a hands-on cipher lab.',
    minutes: 30,
    topic: 'Cryptography',
    objectives: [
      'Tell encoding, encryption and hashing apart',
      'Explain symmetric and asymmetric (public-key) encryption',
      'Describe how passwords should be stored using salted, slow hashes',
      'Explain digital signatures, certificates and end-to-end encryption',
    ],
    sections: [
      {
        heading: 'Encoding, encryption and hashing',
        blocks: [
          { type: 'p', text: 'These three are often confused, and the confusion causes real security bugs.' },
          {
            type: 'list',
            items: [
              'Encoding (Base64, URL encoding) changes the format of data so systems can handle it. There is no key. Anyone can decode it. It is not security.',
              'Encryption scrambles data with a key so only someone with the right key can read it. It is reversible by design.',
              'Hashing turns any input into a fixed-length fingerprint (for example SHA-256). It is one-way: you cannot get the input back. Change one character and the hash changes completely (the avalanche effect).',
            ],
          },
          { type: 'tip', text: 'If someone says a password is "encrypted in Base64", it is not protected at all.' },
        ],
      },
      {
        heading: 'Symmetric and asymmetric encryption',
        blocks: [
          { type: 'p', text: 'Symmetric encryption uses one shared secret key to lock and unlock (AES is the modern standard). It is very fast, but both sides must somehow share the key safely.' },
          { type: 'p', text: 'Asymmetric (public-key) encryption uses a key pair. Anything locked with the public key can only be unlocked with the matching private key. You can publish the public key freely. RSA and elliptic-curve cryptography are common examples.' },
          { type: 'p', text: 'Real systems combine both. When you visit an HTTPS site, TLS uses public-key cryptography to agree a fresh symmetric session key, then uses fast AES or ChaCha20 for the actual data.' },
          { type: 'example', title: 'The padlock analogy', text: 'A public key is like an open padlock you hand out to anyone. People can snap it shut on a box and send it to you, but only your private key opens it.' },
        ],
      },
      {
        heading: 'Storing passwords properly',
        blocks: [
          { type: 'p', text: 'Websites should never store your actual password. They store a hash, then hash what you type at login and compare. But plain fast hashes are weak: attackers precompute hashes of common passwords (rainbow tables) or guess billions per second on graphics cards.' },
          {
            type: 'list',
            items: [
              'Salt: a random value added to each password before hashing, so identical passwords get different hashes and precomputed tables are useless.',
              'Slow, memory-hard algorithms such as Argon2id, scrypt or bcrypt make each guess expensive.',
              'Pepper: an extra secret stored separately from the database, adding another layer.',
            ],
          },
          { type: 'tip', text: 'This is why the length of your password matters so much: each extra random word multiplies the attacker\'s work.' },
        ],
      },
      {
        heading: 'Signatures, certificates and end-to-end encryption',
        blocks: [
          {
            type: 'list',
            items: [
              'Digital signature: the sender signs a hash of a message with their private key; anyone can verify it with the public key. It proves who sent it (authenticity) and that it was not changed (integrity).',
              'Certificate: a signed document from a certificate authority saying "this public key belongs to this domain". Your browser trusts a list of these authorities.',
              'End-to-end encryption (E2EE): only the sender and recipient hold the keys, so even the service provider cannot read messages (Signal, WhatsApp).',
              'Quantum computers could one day break today\'s public-key algorithms. NIST published its first post-quantum standards (ML-KEM and ML-DSA) in 2024 and migration is under way.',
            ],
          },
          { type: 'tip', text: 'Never invent your own cryptography. Use well-reviewed libraries and standard algorithms.' },
        ],
      },
    ],
    takeaways: [
      'Encoding is not encryption; hashing is one-way.',
      'Symmetric = one shared key; asymmetric = public/private pair. TLS uses both.',
      'Passwords should be stored with salted, slow hashes like Argon2id or bcrypt.',
      'Signatures prove who sent something and that it was not changed.',
    ],
    flashcards: [
      { front: 'Hashing', back: 'A one-way function producing a fixed-length fingerprint of data.' },
      { front: 'Salt', back: 'A random value added to each password before hashing.' },
      { front: 'AES', back: 'The standard symmetric encryption algorithm.' },
      { front: 'Public key', back: 'The half of a key pair you can share; used to encrypt to you or verify your signature.' },
      { front: 'Digital signature', back: 'Proves authenticity and integrity using the sender\'s private key.' },
      { front: 'Base64', back: 'An encoding, not encryption. Anyone can reverse it.' },
      { front: 'E2EE', back: 'End-to-end encryption: only the communicating users can read messages.' },
      { front: 'Argon2id', back: 'A modern, memory-hard password hashing algorithm.' },
    ],
    activity: {
      kind: 'cipher-lab',
      title: 'Cipher lab',
      intro: 'Crack a classic cipher, watch the avalanche effect of a real hash function, and see why encoding is not encryption. Everything runs in your browser.',
      caesar: { ciphertext: 'QHYHU UHXVH SDVVZRUGV', shift: 3, plaintext: 'NEVER REUSE PASSWORDS' },
    },
    badge: { name: 'Codebreaker', description: 'Completed Module 9: Cryptography essentials' },
    sources: [
      'CyBOK – Applied Cryptography and Cryptography Knowledge Areas (cybok.org, OGL v3.0)',
      'OWASP Password Storage Cheat Sheet (owasp.org, CC BY-SA 4.0)',
      'NIST FIPS 203/204 post-quantum standards (nist.gov, US public domain)',
    ],
  },
  {
    slug: 'identity-and-access',
    number: 10,
    level: 3,
    title: 'Identity and access management',
    summary: 'Authentication factors, passkeys, single sign-on, least privilege and zero trust: who gets in, and what they can touch.',
    minutes: 25,
    topic: 'Identity and access',
    objectives: [
      'Distinguish authentication from authorisation',
      'Rank MFA methods from weakest to phishing-resistant',
      'Explain passkeys, SSO and OAuth at a high level',
      'Apply least privilege and zero-trust thinking',
    ],
    sections: [
      {
        heading: 'Authentication vs authorisation',
        blocks: [
          { type: 'p', text: 'Authentication answers "who are you?". Authorisation answers "what are you allowed to do?". Many serious breaches happen when a system checks the first but forgets the second, for example letting any logged-in user open another user\'s invoice by changing a number in the URL.' },
          {
            type: 'list',
            items: [
              'Something you know: a password or PIN.',
              'Something you have: a phone, a security key, a smart card.',
              'Something you are: a fingerprint or face.',
              'Multi-factor authentication (MFA) combines two or more different types.',
            ],
          },
        ],
      },
      {
        heading: 'Not all MFA is equal',
        blocks: [
          {
            type: 'list',
            items: [
              'SMS codes: much better than nothing, but vulnerable to SIM-swap fraud and real-time phishing.',
              'Authenticator app codes (TOTP): stronger, but can still be phished on a fake site in real time.',
              'Push approvals: convenient, but open to MFA fatigue. Number matching helps.',
              'Passkeys and FIDO2 security keys: phishing-resistant, because the key is bound to the real website\'s domain and will not work on a look-alike.',
            ],
          },
          { type: 'p', text: 'A passkey is a key pair stored on your device or password manager. The website keeps only the public key, so a breach of the site leaks nothing reusable, and there is no password to phish.' },
          { type: 'tip', text: 'Turn on passkeys wherever they are offered, starting with your email, Google, Apple and Microsoft accounts.' },
        ],
      },
      {
        heading: 'SSO, OAuth and sessions',
        blocks: [
          { type: 'p', text: 'Single sign-on (SSO) lets one identity provider (your university or Microsoft account) log you into many services. It means fewer passwords but makes that one account extremely valuable.' },
          { type: 'p', text: 'OAuth lets you grant an app limited access to an account without sharing your password ("Allow this app to view your calendar"). Always read the permissions requested.' },
          { type: 'p', text: 'After login, websites give your browser a session token, usually a cookie. Whoever holds it is treated as you, which is why infostealers target cookies and why "log out of all devices" is useful after a compromise.' },
        ],
      },
      {
        heading: 'Least privilege and zero trust',
        blocks: [
          {
            type: 'list',
            items: [
              'Least privilege: give people and programs only the access they need, for only as long as they need it.',
              'Separate admin accounts: use a normal account daily and an admin account only for admin tasks.',
              'Joiners, movers and leavers: add, change and remove access promptly when people start, change role or leave.',
              'Zero trust: never assume something is safe because it is "inside the network". Verify every request using identity, device health and context.',
            ],
          },
          { type: 'example', title: 'The leaver', text: 'A society treasurer graduates but still has admin rights on the society bank account and Instagram. When their personal email is hacked a year later, the attacker gains both. An offboarding checklist would have removed that access.' },
        ],
      },
    ],
    takeaways: [
      'Authentication = who you are; authorisation = what you can do.',
      'Passkeys and security keys are phishing-resistant; SMS is the weakest MFA.',
      'Session cookies are as valuable as passwords.',
      'Least privilege and zero trust limit the damage of any one compromise.',
    ],
    flashcards: [
      { front: 'Authorisation', back: 'Deciding what an authenticated user is allowed to do.' },
      { front: 'Passkey', back: 'A phishing-resistant login based on a key pair bound to the real website.' },
      { front: 'SIM swap', back: 'Fraudster moves your phone number to their SIM to receive your SMS codes.' },
      { front: 'Least privilege', back: 'Only the minimum access needed, for the minimum time.' },
      { front: 'Zero trust', back: 'Verify every request explicitly; no implicit trust based on network location.' },
      { front: 'OAuth', back: 'A standard for granting apps limited access without sharing your password.' },
      { front: 'Session token', back: 'The cookie or token that keeps you logged in; whoever holds it is treated as you.' },
    ],
    activity: {
      kind: 'scenarios',
      title: 'Access control decisions',
      intro: 'You are the new IT volunteer for a student society. Make the right call.',
      rounds: [
        { context: 'MFA choice', prompt: 'Which login protection would best stop a convincing fake login page from working?', options: ['SMS codes', 'Authenticator app codes', 'A passkey or FIDO2 security key', 'A longer security question'], correctIndex: 2, explanation: 'Passkeys and security keys check the website\'s real domain, so they do not work on a look-alike site.' },
        { context: 'Permissions', prompt: 'A new events officer needs to post on the society Instagram. What access should they get?', options: ['The owner password shared by WhatsApp', 'Their own login with a role that can post but not change account settings', 'Full admin on every society account', 'Nothing until next year'], correctIndex: 1, explanation: 'Individual accounts with role-limited access follow least privilege and leave an audit trail.' },
        { context: 'Leaver', prompt: 'The old president graduated last month. What should happen to their access?', options: ['Keep it in case they want to help', 'Remove all their access and rotate any shared passwords they knew', 'Only change the Wi-Fi password', 'Wait until something goes wrong'], correctIndex: 1, explanation: 'Leaver processes remove access and rotate secrets the person knew.' },
        { context: 'Web app bug', code: 'GET /api/invoices/1043   (your invoice)\nGET /api/invoices/1044   (returns another member\'s invoice!)', prompt: 'What type of flaw is this?', options: ['An authentication failure', 'A broken access control (authorisation) flaw, also called IDOR', 'A DDoS', 'An encryption failure'], correctIndex: 1, explanation: 'You are logged in correctly, but the server fails to check the invoice belongs to you. This is broken access control.' },
        { context: 'After a hack', prompt: 'Your email password was phished and changed back. What else should you do to kick the attacker out?', options: ['Nothing else', 'Sign out of all sessions, review app permissions and forwarding rules, and turn on a passkey', 'Delete your inbox', 'Change your profile photo'], correctIndex: 1, explanation: 'Attackers keep access via live sessions, OAuth apps and mail-forwarding rules. Remove them all.' },
      ],
    },
    badge: { name: 'Gatekeeper', description: 'Completed Module 10: Identity and access management' },
    sources: [
      'NCSC – Multi-factor authentication guidance (ncsc.gov.uk, OGL v3.0)',
      'NIST SP 800-63B Digital Identity Guidelines (nist.gov, US public domain)',
      'NIST SP 800-207 Zero Trust Architecture (nist.gov, US public domain)',
      'FIDO Alliance – Passkeys overview (fidoalliance.org)',
    ],
  },
  {
    slug: 'incident-response',
    number: 11,
    level: 3,
    title: 'Incident response',
    summary: 'What to do when things go wrong: the incident-response lifecycle, personal recovery steps, evidence, and how to report in the UK.',
    minutes: 25,
    topic: 'Incident response',
    objectives: [
      'Describe the incident-response lifecycle',
      'Follow a recovery plan for a hacked personal account',
      'Explain why evidence and timelines matter',
      'Know where to report incidents and fraud in the UK',
    ],
    sections: [
      {
        heading: 'The incident-response lifecycle',
        blocks: [
          { type: 'p', text: 'Security teams follow a repeatable process so they do not panic or destroy evidence. NIST describes it in four phases; many teams expand it into six steps (PICERL).' },
          {
            type: 'list',
            items: [
              'Preparation: plans, contacts, backups, logging and practice exercises before anything happens.',
              'Identification (detection and analysis): is this really an incident? What is affected? How bad is it?',
              'Containment: stop the spread, for example by isolating a laptop from the network or disabling a compromised account.',
              'Eradication: remove the cause, such as malware, attacker accounts or the exploited vulnerability.',
              'Recovery: restore systems from clean backups and watch closely for signs the attacker returns.',
              'Lessons learned: a blameless review of what happened and what to improve.',
            ],
          },
          { type: 'tip', text: 'Isolate rather than switch off. Unplugging the network cable stops spread while keeping memory evidence that a shutdown would destroy.' },
        ],
      },
      {
        heading: 'When your own account is hacked',
        blocks: [
          {
            type: 'list',
            items: [
              'Use a clean device to change the password and turn on MFA or a passkey.',
              'Sign out of all sessions and remove unknown devices.',
              'Check recovery email and phone, mail-forwarding rules and connected apps; attackers add these to get back in.',
              'Warn your contacts that messages from you may be fake.',
              'Change the password anywhere else you used the same one.',
              'Call your bank using the number on your card if money or cards may be involved.',
            ],
          },
          { type: 'example', title: 'Sami\'s Instagram', text: 'Sami\'s account started posting crypto "investment" stories. He used the platform\'s hacked-account recovery, reset his password, removed an unknown linked email, turned on an authenticator app, and posted a warning. Two friends had already sent money, so they reported it to Report Fraud, the UK\'s police fraud and cyber crime service.' },
        ],
      },
      {
        heading: 'Evidence and timelines',
        blocks: [
          { type: 'p', text: 'Write down what happened, when, and what you did, with screenshots, message headers, and transaction IDs. Investigators, banks and insurers all ask for this. In organisations, preserving logs and disk images properly (chain of custody) can decide whether a case can go to court.' },
        ],
      },
      {
        heading: 'Reporting in the UK',
        blocks: [
          {
            type: 'list',
            items: [
              'Fraud and cyber crime: Report Fraud (reportfraud.police.uk, which replaced Action Fraud in England, Wales and Northern Ireland in December 2025) or Police Scotland on 101.',
              'Suspicious emails: report@phishing.gov.uk. Suspicious texts: forward to 7726.',
              'Organisations: the NCSC incident reporting service for significant incidents.',
              'Personal data breaches by an organisation: usually reported to the ICO within 72 hours under UK GDPR.',
              'At university: your IT service desk or security team, straight away.',
            ],
          },
        ],
      },
    ],
    takeaways: [
      'Prepare, identify, contain, eradicate, recover, learn.',
      'Isolate infected devices rather than switching them off.',
      'Recovering an account means removing the attacker\'s ways back in, not just changing the password.',
      'Report quickly; under UK GDPR organisations usually have 72 hours to notify the ICO.',
    ],
    flashcards: [
      { front: 'Containment', back: 'Stopping an incident spreading, e.g. isolating a device or disabling an account.' },
      { front: 'Eradication', back: 'Removing the root cause of the incident.' },
      { front: 'Chain of custody', back: 'A record of who handled evidence and when, so it stays trustworthy.' },
      { front: 'Lessons learned', back: 'A blameless review after an incident to improve defences.' },
      { front: 'ICO breach deadline', back: 'Usually within 72 hours of becoming aware of a reportable personal data breach.' },
      { front: 'Why isolate instead of shutting down?', back: 'It stops spread while preserving memory evidence.' },
    ],
    activity: {
      kind: 'scenarios',
      title: 'Incident commander',
      intro: 'A ransomware alert has just fired on a lab PC. Make each decision in order.',
      rounds: [
        { context: '09:02 – first alert', prompt: 'Antivirus flags ransomware on Lab-PC-14 and files are being renamed. What is your first action?', options: ['Shut the PC down immediately', 'Disconnect it from the network (isolate) and alert the security team', 'Email all staff with the details', 'Run a full scan and wait'], correctIndex: 1, explanation: 'Containment first: isolate to stop the spread while keeping evidence.' },
        { context: '09:20 – scoping', prompt: 'What is the most useful next question?', options: ['Who is to blame?', 'Which accounts and systems did this PC touch, and is anything else affected?', 'How much is the ransom?', 'Can we hide this?'], correctIndex: 1, explanation: 'Identification means understanding scope before you eradicate.' },
        { context: '11:00 – root cause', prompt: 'Logs show the attacker logged in to Remote Desktop with a staff password found in a breach. What is eradication here?', options: ['Restore the PC and carry on', 'Remove the malware, reset the compromised credentials, close or protect Remote Desktop with MFA', 'Buy new PCs', 'Change the Wi-Fi name'], correctIndex: 1, explanation: 'Eradication removes both the malware and the way in.' },
        { context: '14:00 – personal data', prompt: 'Student records may have been copied. What legal duty may apply?', options: ['None', 'Assess and, if required, report to the ICO within 72 hours', 'Report only if a journalist asks', 'Report within one year'], correctIndex: 1, explanation: 'UK GDPR requires notifiable breaches to be reported to the ICO within 72 hours of awareness.' },
        { context: 'Next week', prompt: 'What makes a good lessons-learned review?', options: ['Finding someone to discipline', 'A blameless timeline, what worked, what failed, and owned actions with deadlines', 'Deleting the logs', 'Skipping it if things are fixed'], correctIndex: 1, explanation: 'Blameless reviews encourage honesty and lead to real improvements.' },
      ],
    },
    badge: { name: 'First Responder', description: 'Completed Module 11: Incident response' },
    sources: [
      'NIST SP 800-61 Rev. 3 – Incident Response Recommendations (nist.gov, US public domain)',
      'NCSC – Incident management collection and "Recovering a hacked account" (ncsc.gov.uk, OGL v3.0)',
      'ICO – Personal data breaches guidance (ico.org.uk, OGL v3.0)',
    ],
  },
  {
    slug: 'law-and-ethics',
    number: 12,
    level: 3,
    title: 'Cyber law and ethics',
    summary: 'The Computer Misuse Act, UK GDPR, responsible disclosure and the line between ethical hacking and crime.',
    minutes: 20,
    topic: 'Law and ethics',
    objectives: [
      'Summarise the offences in the Computer Misuse Act 1990',
      'Explain the core principles of UK GDPR',
      'Describe responsible (coordinated) vulnerability disclosure',
      'Decide whether a security activity is legal and ethical',
    ],
    sections: [
      {
        heading: 'The Computer Misuse Act 1990',
        blocks: [
          { type: 'p', text: 'The UK\'s main hacking law makes it a crime to access or change computer material without authorisation. Curiosity is not a defence, and neither is "I didn\'t change anything".' },
          {
            type: 'list',
            items: [
              'Section 1: unauthorised access to computer material (e.g. logging into someone else\'s account with a guessed password).',
              'Section 2: unauthorised access with intent to commit a further offence (e.g. to commit fraud).',
              'Section 3: unauthorised acts that impair a computer (e.g. deploying malware or a DDoS).',
              'Section 3ZA: unauthorised acts causing, or risking, serious damage (e.g. to national infrastructure).',
              'Section 3A: making, supplying or obtaining tools for use in these offences.',
            ],
          },
          { type: 'tip', text: 'The key word is authorisation. The same scan is a job when the owner has given written permission, and a crime when they have not.' },
        ],
      },
      {
        heading: 'Data protection: UK GDPR',
        blocks: [
          { type: 'p', text: 'UK GDPR and the Data Protection Act 2018 govern personal data. Organisations must process it lawfully, fairly and transparently; collect only what they need; keep it accurate; keep it no longer than necessary; and protect it with appropriate security. Individuals have rights, including access to their data and, in some cases, erasure.' },
        ],
      },
      {
        heading: 'Ethical hacking and disclosure',
        blocks: [
          {
            type: 'list',
            items: [
              'Get written authorisation that states the scope (which systems), timing and methods.',
              'Stay within scope. Finding a way into a system out of scope means stopping, not exploring.',
              'Protect any data you see and do not keep it.',
              'If you find a vulnerability by accident, report it through the organisation\'s security.txt file, vulnerability disclosure policy or bug bounty, and give them time to fix it before talking publicly.',
              'Practise legally on deliberately vulnerable labs and capture-the-flag (CTF) platforms.',
            ],
          },
          { type: 'example', title: 'The curious student', text: 'A student noticed their university portal showed other students\' grades if they changed a number in the URL. Downloading everyone\'s grades "to prove it" would be a Computer Misuse Act offence and a data breach. Reporting one example to the IT security team, then stopping, is the ethical route.' },
        ],
      },
    ],
    takeaways: [
      'Accessing systems without authorisation is a crime, even out of curiosity.',
      'UK GDPR requires personal data to be minimised, accurate and secure.',
      'Ethical hacking needs written permission and a defined scope.',
      'Report vulnerabilities responsibly and stop once you have proof.',
    ],
    flashcards: [
      { front: 'CMA 1990 Section 1', back: 'Unauthorised access to computer material.' },
      { front: 'CMA Section 3', back: 'Unauthorised acts impairing a computer, e.g. malware or DDoS.' },
      { front: 'Scope', back: 'The agreed systems, times and methods for a security test.' },
      { front: 'security.txt', back: 'A file at /.well-known/security.txt telling researchers how to report vulnerabilities.' },
      { front: 'Data minimisation', back: 'Collect and keep only the personal data you actually need.' },
      { front: 'Bug bounty', back: 'A programme that rewards researchers for responsibly reporting vulnerabilities.' },
    ],
    activity: {
      kind: 'safe-or-unsafe',
      title: 'Legal or illegal?',
      intro: 'Decide whether each activity is legal and ethical in the UK.',
      labels: ['Legal', 'Illegal'],
      items: [
        { situation: 'Running a port scan against your own home router to see what is exposed.', safe: true, explanation: 'You own it, so you are authorised.' },
        { situation: 'Guessing your flatmate\'s Instagram password "as a joke" and reading their messages.', safe: false, explanation: 'Unauthorised access under Section 1 of the Computer Misuse Act, whatever the motive.' },
        { situation: 'Solving challenges on a CTF platform that provides deliberately vulnerable machines.', safe: true, explanation: 'The platform owner authorises you to attack those targets.' },
        { situation: 'Scanning your university\'s servers for vulnerabilities without permission because you want to help.', safe: false, explanation: 'Good intentions do not equal authorisation. Ask the security team first.' },
        { situation: 'Reporting a bug you found to a company\'s published bug bounty programme and staying within its rules.', safe: true, explanation: 'This is coordinated disclosure within an authorised scope.' },
        { situation: 'Paying for a "booter" service to knock a rival gamer offline.', safe: false, explanation: 'DDoS is a Section 3 offence. UK police actively pursue booter customers.' },
        { situation: 'A pentester, with a signed contract and scope, tests a company\'s website during agreed hours.', safe: true, explanation: 'Written authorisation and scope make this legal.' },
      ],
    },
    badge: { name: 'White Hat', description: 'Completed Module 12: Cyber law and ethics' },
    sources: [
      'Computer Misuse Act 1990 (legislation.gov.uk, OGL v3.0)',
      'ICO – Guide to the UK GDPR (ico.org.uk, OGL v3.0)',
      'CyBOK – Law & Regulation Knowledge Area (cybok.org, OGL v3.0)',
      'NCSC – Vulnerability Disclosure Toolkit (ncsc.gov.uk, OGL v3.0)',
    ],
  },
]
