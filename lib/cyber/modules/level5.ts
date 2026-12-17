import type { CyberModule } from '../course'

/** Level 5: Professional practice. */
export const LEVEL_5: CyberModule[] = [
  {
    slug: 'ethical-hacking-and-pentesting',
    number: 17,
    level: 5,
    title: 'Ethical hacking and penetration testing',
    summary: 'How professional penetration tests are scoped, run and reported, the core tools, and where to practise legally.',
    minutes: 30,
    topic: 'Penetration testing',
    objectives: [
      'Describe the phases of a penetration test',
      'Explain rules of engagement and why scope matters',
      'Name common tools and what each phase uses them for',
      'Write a useful finding for a pentest report',
    ],
    sections: [
      {
        heading: 'What a penetration test is',
        blocks: [
          { type: 'p', text: 'A penetration test is an authorised, simulated attack to find and prove weaknesses before criminals do. It is different from a vulnerability scan (automated, broad, no exploitation) and from a red-team exercise (a long, stealthy campaign testing detection and response, often against the whole organisation).' },
          {
            type: 'list',
            items: [
              'Black box: the tester starts with no inside knowledge, like an outside attacker.',
              'Grey box: some knowledge or a normal user account.',
              'White box: full access to source code and documentation, for the most thorough results.',
            ],
          },
        ],
      },
      {
        heading: 'The phases',
        blocks: [
          {
            type: 'list',
            items: [
              'Pre-engagement: scope, rules of engagement, emergency contacts and written authorisation.',
              'Reconnaissance: passive (public information, DNS, certificate logs) and active (scanning with tools such as Nmap).',
              'Enumeration and vulnerability analysis: identifying versions, misconfigurations and weaknesses (e.g. Nikto, OpenVAS, Burp Suite for web).',
              'Exploitation: safely proving a weakness is real (e.g. Metasploit, manual techniques).',
              'Post-exploitation: what could an attacker reach from here? Privilege escalation and lateral movement, within scope.',
              'Reporting: clear findings with evidence, risk ratings and fixes, plus an executive summary.',
              'Retest: confirming fixes work.',
            ],
          },
          { type: 'tip', text: 'Rules of engagement normally forbid destructive tests, denial of service and social engineering unless explicitly agreed.' },
        ],
      },
      {
        heading: 'A good finding',
        blocks: [
          { type: 'p', text: 'A report is the product the client pays for. Each finding should include: a clear title, a risk rating with justification, the affected assets, step-by-step reproduction with evidence, the business impact in plain language, and specific remediation advice.' },
          { type: 'example', title: 'Example finding', text: 'Title: Broken access control in invoice API. Risk: High. Impact: any logged-in customer can download any other customer\'s invoices, exposing names, addresses and purchase history (UK GDPR breach risk). Evidence: requests and responses for IDs 1043 and 1044. Fix: verify invoice ownership on the server for every request; add an automated test.' },
        ],
      },
      {
        heading: 'Practising legally',
        blocks: [
          {
            type: 'list',
            items: [
              'Build a home lab with virtual machines (VirtualBox or UTM) and deliberately vulnerable targets such as OWASP Juice Shop, DVWA or Metasploitable.',
              'Use CTF and training platforms: picoCTF (free), OverTheWire wargames (free), Hack The Box and TryHackMe (free tiers), PortSwigger Web Security Academy (free).',
              'Join your university\'s cyber society or the UK Cyber 9/12 and CyberFirst competitions.',
            ],
          },
          { type: 'tip', text: 'Keep notes of everything you learn, ideally as public write-ups of retired challenges. They make an excellent portfolio for job applications.' },
        ],
      },
    ],
    takeaways: [
      'A pentest is authorised, scoped and ends in an actionable report.',
      'Phases: pre-engagement, recon, enumeration, exploitation, post-exploitation, reporting, retest.',
      'Good findings explain business impact and give specific fixes.',
      'Practise on labs and CTFs designed for it, never on real systems without permission.',
    ],
    flashcards: [
      { front: 'Rules of engagement', back: 'The agreed limits of a test: scope, timing, methods, contacts.' },
      { front: 'Grey box test', back: 'A test where the tester has partial knowledge or a normal user account.' },
      { front: 'Nmap', back: 'A network scanner used to discover hosts, open ports and services.' },
      { front: 'Burp Suite', back: 'A web proxy used to intercept and test web application traffic.' },
      { front: 'Red team vs pentest', back: 'Red team: long, stealthy, tests detection and response. Pentest: focused, finds as many weaknesses as possible.' },
      { front: 'OWASP Juice Shop', back: 'A free, deliberately insecure web app for practising web hacking legally.' },
      { front: 'Privilege escalation', back: 'Gaining higher permissions than you started with, e.g. user to admin.' },
    ],
    activity: {
      kind: 'scenarios',
      title: 'On the engagement',
      intro: 'You are a junior penetration tester on your first client job. Make the professional call.',
      rounds: [
        { context: 'Day 0', prompt: 'The client says "go ahead and test our website" on a phone call. What do you need before starting?', options: ['Nothing, verbal is fine', 'Signed written authorisation with the exact scope, dates and contacts', 'Their admin password', 'A VPN'], correctIndex: 1, explanation: 'Written authorisation and scope protect both you and the client.' },
        { context: 'Recon', prompt: 'Which is passive reconnaissance?', options: ['Running an Nmap scan', 'Reading public certificate-transparency logs to find subdomains', 'Brute-forcing the login', 'Running Metasploit'], correctIndex: 1, explanation: 'Passive recon gathers public information without touching the target\'s systems.' },
        { context: 'Out of scope', prompt: 'While testing the in-scope website you find credentials that would log you into the client\'s HR system, which is out of scope.', options: ['Log in to prove impact', 'Stop, do not use them, and report the finding to your contact immediately', 'Ignore it', 'Sell them'], correctIndex: 1, explanation: 'Never step outside scope. Report urgent findings straight away.' },
        { context: 'Exploitation', prompt: 'You confirm SQL injection in production. What is the safest way to prove it?', options: ['Drop a table to show impact', 'Extract a harmless value such as the database version, and stop', 'Download every customer record', 'Run a DoS'], correctIndex: 1, explanation: 'Use the minimum, non-destructive proof needed.' },
        { context: 'Report', prompt: 'Which finding description is most useful to the client?', options: ['"SQLi lol"', '"The search page is vulnerable to SQL injection. An attacker could read all customer data. Evidence attached. Fix: use parameterised queries in search.ts."', '"Your site is insecure"', '"CVSS 9"'], correctIndex: 1, explanation: 'Clear impact, evidence and a specific fix make a finding actionable.' },
      ],
    },
    badge: { name: 'Ethical Hacker', description: 'Completed Module 17: Ethical hacking and penetration testing' },
    sources: [
      'NCSC – Penetration testing guidance (ncsc.gov.uk, OGL v3.0)',
      'NIST SP 800-115 – Technical Guide to Information Security Testing (nist.gov, US public domain)',
      'OWASP Web Security Testing Guide (owasp.org, CC BY-SA 4.0)',
      'PTES – Penetration Testing Execution Standard (pentest-standard.org)',
    ],
  },
  {
    slug: 'cloud-security',
    number: 18,
    level: 5,
    title: 'Cloud security',
    summary: 'The shared responsibility model, cloud identity and permissions, misconfigured storage, secrets management and logging in AWS, Azure and Google Cloud.',
    minutes: 25,
    topic: 'Cloud security',
    objectives: [
      'Explain the shared responsibility model for IaaS, PaaS and SaaS',
      'Describe why cloud identity (IAM) is the new perimeter',
      'Recognise common cloud misconfigurations',
      'Keep secrets out of code',
    ],
    sections: [
      {
        heading: 'Shared responsibility',
        blocks: [
          { type: 'p', text: 'Cloud providers secure the cloud itself (data centres, hardware, the core platform). Customers secure what they put in the cloud. How much falls to you depends on the service type.' },
          {
            type: 'list',
            items: [
              'IaaS (e.g. virtual machines): you manage the operating system, patches, network rules, apps, data and identities.',
              'PaaS (e.g. managed databases, Vercel, Heroku): the provider manages the OS; you manage your code, configuration, data and access.',
              'SaaS (e.g. Microsoft 365, Google Workspace): the provider manages almost everything; you still own your data, user accounts, sharing settings and MFA.',
            ],
          },
          { type: 'tip', text: 'Whatever the model, you are always responsible for your data and who can access it.' },
        ],
      },
      {
        heading: 'Identity is the new perimeter',
        blocks: [
          { type: 'p', text: 'In the cloud, anyone with valid credentials can reach the management console from anywhere. Most cloud breaches involve stolen keys or over-permissive roles, not exotic exploits.' },
          {
            type: 'list',
            items: [
              'Enforce MFA (ideally phishing-resistant) for every human, especially administrators.',
              'Lock away the root or global-admin account and use it almost never.',
              'Use roles with least-privilege policies instead of long-lived access keys.',
              'Review permissions regularly and remove unused ones.',
            ],
          },
        ],
      },
      {
        heading: 'Common misconfigurations',
        blocks: [
          {
            type: 'list',
            items: [
              'Public storage buckets containing private data.',
              'Databases or admin ports open to 0.0.0.0/0 (the whole internet).',
              'Logging (CloudTrail, Azure Activity Log, Cloud Audit Logs) turned off.',
              'No budget alerts, so cryptomining on stolen keys goes unnoticed.',
              'Default encryption or backups not enabled.',
            ],
          },
          { type: 'example', title: 'Capital One, 2019', text: 'A misconfigured web application firewall let an attacker trick a cloud server into revealing temporary credentials from its metadata service. Over-broad permissions then allowed access to data on more than 100 million people. Both the misconfiguration and the excessive permissions were the customer\'s responsibility.' },
        ],
      },
      {
        heading: 'Secrets management',
        blocks: [
          { type: 'p', text: 'API keys, database passwords and tokens must never be committed to code repositories, even private ones. Bots scan public GitHub for leaked keys within minutes.' },
          {
            type: 'list',
            items: [
              'Store secrets in environment variables or a secrets manager (AWS Secrets Manager, Azure Key Vault, Vercel environment variables).',
              'Use .gitignore for .env files and enable secret scanning on repositories.',
              'If a secret leaks, rotate it immediately: deleting the commit is not enough because history and forks keep it.',
            ],
          },
        ],
      },
    ],
    takeaways: [
      'The provider secures the cloud; you secure what you put in it.',
      'Identity and permissions are the main cloud attack surface.',
      'Public buckets, open ports and disabled logging cause most cloud breaches.',
      'Keep secrets out of code, and rotate any secret that leaks.',
    ],
    flashcards: [
      { front: 'Shared responsibility model', back: 'Provider secures the cloud infrastructure; customer secures their data, identities and configuration.' },
      { front: 'IaaS', back: 'Infrastructure as a service: you manage OS, apps and data on rented infrastructure.' },
      { front: 'SaaS', back: 'Software as a service: you mainly manage users, data and settings.' },
      { front: '0.0.0.0/0', back: 'A rule meaning "the entire internet".' },
      { front: 'Secret leaked in Git?', back: 'Rotate it immediately; removing the commit is not enough.' },
      { front: 'CloudTrail', back: 'AWS service logging API activity in an account.' },
    ],
    activity: {
      kind: 'safe-or-unsafe',
      title: 'Cloud config review',
      intro: 'Review each cloud setting from a start-up\'s account.',
      labels: ['Secure', 'Misconfigured'],
      items: [
        { situation: 'An S3 bucket named "customer-passport-scans" allows public read access "so the website can load images".', safe: false, explanation: 'Sensitive documents must never be public. Use signed URLs and private buckets.' },
        { situation: 'The root account has a hardware security key and is not used for daily work.', safe: true, explanation: 'Exactly right: lock away the most powerful account.' },
        { situation: 'A .env file with the production database password was committed to a public GitHub repo, then deleted in the next commit.', safe: false, explanation: 'Git history keeps it. Rotate the password immediately.' },
        { situation: 'The production database security group allows port 5432 from 0.0.0.0/0.', safe: false, explanation: 'The database is reachable from the whole internet. Restrict it to the app servers.' },
        { situation: 'Audit logging is enabled in all regions and alerts fire on root login or disabled logging.', safe: true, explanation: 'Logging plus alerts on high-risk actions is best practice.' },
        { situation: 'A developer\'s access key with full admin rights is three years old and used in a laptop script.', safe: false, explanation: 'Long-lived, over-privileged keys are a top cause of cloud breaches. Use short-lived, least-privilege roles.' },
        { situation: 'App secrets are stored in the platform\'s encrypted environment variables and read at runtime.', safe: true, explanation: 'Secrets stay out of code and can be rotated without redeploying code changes.' },
      ],
    },
    badge: { name: 'Cloud Guardian', description: 'Completed Module 18: Cloud security' },
    sources: [
      'NCSC – Cloud security guidance and 14 Cloud Security Principles (ncsc.gov.uk, OGL v3.0)',
      'CISA/NSA – Top ten cloud security mitigation strategies (cisa.gov, US public domain)',
      'OWASP Secrets Management Cheat Sheet (owasp.org, CC BY-SA 4.0)',
    ],
  },
  {
    slug: 'risk-governance-frameworks',
    number: 19,
    level: 5,
    title: 'Risk, governance and frameworks',
    summary: 'Think like a security manager: risk assessment, controls, NIST CSF 2.0, Cyber Essentials, ISO 27001 and security culture.',
    minutes: 25,
    topic: 'Risk and governance',
    objectives: [
      'Calculate and prioritise risk using likelihood and impact',
      'Choose a risk treatment: avoid, reduce, transfer or accept',
      'Name the six functions of NIST CSF 2.0 and the five Cyber Essentials controls',
      'Explain the role of policies, ISO 27001 and security culture',
    ],
    sections: [
      {
        heading: 'Risk in one line',
        blocks: [
          { type: 'p', text: 'Risk is the chance of something bad happening multiplied by how bad it would be: risk = likelihood × impact. An asset is what you want to protect, a threat is what could harm it, and a vulnerability is the weakness the threat could exploit.' },
          {
            type: 'list',
            items: [
              'Avoid: stop the risky activity (do not store card numbers at all).',
              'Reduce (mitigate): add controls such as MFA, backups or training.',
              'Transfer: share the risk, for example through cyber insurance or an outsourced provider.',
              'Accept: consciously live with a low risk, and record the decision and who owns it.',
            ],
          },
          { type: 'tip', text: 'A risk register lists each risk, its owner, its rating, the treatment chosen and a review date. Unowned risks tend to be forgotten.' },
        ],
      },
      {
        heading: 'Types of control',
        blocks: [
          {
            type: 'list',
            items: [
              'Preventive: stop an incident (MFA, firewalls).',
              'Detective: spot it (logging, alerts, CCTV).',
              'Corrective: fix it afterwards (backups, incident response).',
              'And by nature: technical (software), administrative (policies, training) and physical (locks, badges).',
            ],
          },
          { type: 'p', text: 'Defence in depth layers different controls so that when one fails, another still protects you.' },
        ],
      },
      {
        heading: 'Frameworks you will meet',
        blocks: [
          {
            type: 'list',
            items: [
              'NIST Cybersecurity Framework 2.0 (2024): six functions. Govern, Identify, Protect, Detect, Respond, Recover. "Govern" was added in 2.0 to put strategy, roles and supply-chain risk at the centre.',
              'Cyber Essentials (UK government-backed certification): five technical controls. Firewalls, secure configuration, user access control, malware protection, and security update management.',
              'ISO/IEC 27001: an international standard for an information security management system (ISMS), certified by external auditors.',
              'NCSC Cyber Assessment Framework (CAF): used for critical national infrastructure and increasingly by other organisations.',
              'PCI DSS: required by anyone who handles payment card data.',
            ],
          },
        ],
      },
      {
        heading: 'Security culture',
        blocks: [
          { type: 'p', text: 'People are often called the weakest link, but NCSC guidance argues they are the strongest defence when security is made easy and reporting is welcomed. A good culture means people report mistakes quickly without fear, leaders model good behaviour, and security teams design controls that fit how people actually work.' },
          { type: 'example', title: 'The quick report', text: 'An administrator realised within minutes that she had typed her password into a phishing page. Because her organisation thanks people for reporting, she called the service desk straight away. Her password was reset and sessions revoked before the attacker logged in.' },
        ],
      },
    ],
    takeaways: [
      'Risk = likelihood × impact; every risk needs an owner and a treatment.',
      'Treatments: avoid, reduce, transfer or accept.',
      'NIST CSF 2.0 has six functions; Cyber Essentials has five controls.',
      'A blame-free reporting culture is one of the strongest controls.',
    ],
    flashcards: [
      { front: 'Risk formula', back: 'Likelihood × impact.' },
      { front: 'Risk transfer', back: 'Shifting the financial impact, e.g. cyber insurance.' },
      { front: 'NIST CSF 2.0 functions', back: 'Govern, Identify, Protect, Detect, Respond, Recover.' },
      { front: 'Cyber Essentials controls', back: 'Firewalls, secure configuration, user access control, malware protection, security update management.' },
      { front: 'ISO/IEC 27001', back: 'International standard for an information security management system.' },
      { front: 'Defence in depth', back: 'Layering several different controls so one failure is not fatal.' },
      { front: 'Detective control', back: 'A control that discovers incidents, such as logging and alerting.' },
    ],
    activity: {
      kind: 'scenarios',
      title: 'Risk register',
      intro: 'You are the new security lead at a small online tutoring company. Decide how to treat each risk.',
      rounds: [
        { context: 'Risk 1', prompt: 'The company stores full card numbers to make repeat payments easier. Best treatment?', options: ['Accept', 'Avoid: use the payment provider\'s tokenisation and stop storing card numbers', 'Transfer only', 'Ignore'], correctIndex: 1, explanation: 'Not holding the data removes the risk (and most PCI DSS scope).' },
        { context: 'Risk 2', prompt: 'Staff could fall for phishing and lose their passwords.', options: ['Reduce: phishing-resistant MFA plus training and easy reporting', 'Avoid email entirely', 'Accept', 'Transfer to staff'], correctIndex: 0, explanation: 'Layered controls reduce both likelihood and impact.' },
        { context: 'Risk 3', prompt: 'A major ransomware incident would cost £200,000 in recovery even with good controls.', options: ['Transfer part of the financial impact with cyber insurance, alongside controls', 'Accept with no plan', 'Avoid computers', 'Delete backups'], correctIndex: 0, explanation: 'Insurance transfers residual financial risk; it does not replace controls.' },
        { context: 'Risk 4', prompt: 'The office coffee machine has a weak web interface on the guest network with nothing important on it.', options: ['Spend £50,000 replacing it', 'Accept and record the low risk with an owner and review date', 'Shut down the office', 'Hide it'], correctIndex: 1, explanation: 'Low-likelihood, low-impact risks can be accepted consciously and documented.' },
        { context: 'Framework', prompt: 'A government contract requires a basic UK certification covering five technical controls. Which one?', options: ['ISO 27001', 'Cyber Essentials', 'PCI DSS', 'CVSS'], correctIndex: 1, explanation: 'Many UK government contracts require Cyber Essentials.' },
        { context: 'NIST CSF 2.0', prompt: 'Setting security roles, policy and supply-chain risk management belongs to which function?', options: ['Detect', 'Govern', 'Recover', 'Protect'], correctIndex: 1, explanation: 'Govern was added in CSF 2.0 to cover strategy, roles, policy and supply chain.' },
      ],
    },
    badge: { name: 'Risk Strategist', description: 'Completed Module 19: Risk, governance and frameworks' },
    sources: [
      'NIST Cybersecurity Framework 2.0 (nist.gov, US public domain)',
      'NCSC – Cyber Essentials requirements and Risk management guidance (ncsc.gov.uk, OGL v3.0)',
      'CyBOK – Risk Management & Governance Knowledge Area (cybok.org, OGL v3.0)',
    ],
  },
  {
    slug: 'careers-and-next-steps',
    number: 20,
    level: 5,
    title: 'Careers and your next steps',
    summary: 'Cyber security roles, the skills they need, certifications, free learning paths, and how to build a portfolio that gets you hired.',
    minutes: 20,
    topic: 'Careers',
    objectives: [
      'Describe the main cyber security career paths',
      'Pick sensible entry-level certifications and free learning resources',
      'Plan a portfolio of hands-on evidence',
      'Keep learning as threats change',
    ],
    sections: [
      {
        heading: 'Career paths',
        blocks: [
          {
            type: 'list',
            items: [
              'SOC analyst: monitors and triages alerts. A common first role.',
              'Incident responder and digital forensics: investigates and recovers from breaches.',
              'Penetration tester and red teamer: authorised attackers who find weaknesses.',
              'Security engineer and cloud security engineer: build and run defences.',
              'Application security (AppSec): helps developers write secure code; reviews and tests applications.',
              'Governance, risk and compliance (GRC): policies, audits, risk assessments, frameworks.',
              'Threat intelligence analyst: researches attackers and campaigns.',
              'Security architect and CISO: design strategy and lead security programmes.',
            ],
          },
          { type: 'p', text: 'The UK Cyber Security Council maps these roles into specialisms with recognised professional titles (Associate, Principal, Chartered). You do not need a cyber degree: people move in from IT support, networking, software development, law, psychology and many other fields.' },
        ],
      },
      {
        heading: 'Certifications and free learning',
        blocks: [
          {
            type: 'list',
            items: [
              'Entry level: CompTIA Security+, ISC2 Certified in Cybersecurity (CC; ISC2 has offered free training and exam vouchers), Google Cybersecurity Certificate.',
              'Hands-on offensive: OSCP, eJPT, CREST CPSA/CRT (CREST is widely recognised in the UK).',
              'Management and audit: ISC2 CISSP (needs experience), ISACA CISM/CISA, ISO 27001 Lead Implementer.',
              'Cloud: AWS Security Specialty, Microsoft SC-200/SC-300, Google Professional Cloud Security Engineer.',
              'Free learning: CyBOK (the complete body of knowledge), NCSC guidance, OWASP projects, PortSwigger Web Security Academy, picoCTF, OverTheWire, Cisco Networking Academy free courses, and this course\'s Library page.',
            ],
          },
          { type: 'tip', text: 'Certificates open doors, but interviewers love evidence: a home lab, CTF write-ups, a GitHub project, a blog explaining what you learned.' },
        ],
      },
      {
        heading: 'Build a portfolio',
        blocks: [
          {
            type: 'list',
            items: [
              'Set up a home lab with a SIEM (Wazuh or Elastic) and write about one detection you built.',
              'Complete beginner CTFs and publish write-ups of retired challenges.',
              'Secure one of your own projects: threat model it, scan its dependencies, fix the findings, document what you did.',
              'Contribute to open source, for example OWASP documentation translations or tooling.',
              'Join communities: BSides conferences, OWASP chapters, your university cyber society, and CyberFirst for younger learners.',
            ],
          },
          { type: 'example', title: 'From retail to SOC', text: 'Leah worked in a shop, studied in the evenings, passed Security+, ran a Wazuh lab at home and blogged three investigations. In her interview she walked through one of those posts step by step and got her first SOC analyst job.' },
        ],
      },
      {
        heading: 'Keep learning',
        blocks: [
          { type: 'p', text: 'Threats change weekly. Follow the NCSC weekly threat reports, CISA advisories and reputable security news. Use the AI tutor on this site to explore topics further, and practise often: skills fade without use.' },
        ],
      },
    ],
    takeaways: [
      'Many paths lead into cyber: SOC, IR, pentesting, engineering, AppSec, GRC and more.',
      'Start with an entry certification and plenty of free hands-on learning.',
      'A portfolio of labs and write-ups is often more persuasive than certificates.',
      'Keep up with NCSC and CISA advisories and keep practising.',
    ],
    flashcards: [
      { front: 'GRC', back: 'Governance, risk and compliance.' },
      { front: 'CREST', back: 'A UK-recognised accreditation body for penetration testers and testing companies.' },
      { front: 'CISO', back: 'Chief information security officer: leads security strategy.' },
      { front: 'UK Cyber Security Council', back: 'The UK body for cyber professional standards and chartered titles.' },
      { front: 'PortSwigger Web Security Academy', back: 'Free, hands-on web security training from the makers of Burp Suite.' },
      { front: 'Best evidence for a first cyber job', back: 'Hands-on portfolio: labs, CTF write-ups, projects.' },
    ],
    activity: {
      kind: 'scenarios',
      title: 'Career compass',
      intro: 'Match each person to the role or next step that fits them best.',
      rounds: [
        { context: 'Aisha', prompt: 'Loves puzzles, enjoys breaking things to see how they work, and has done 20 CTFs.', options: ['GRC analyst', 'Penetration tester', 'Payroll officer', 'Data entry'], correctIndex: 1, explanation: 'Offensive curiosity and CTF experience point to penetration testing.' },
        { context: 'Ben', prompt: 'A law graduate interested in data protection, policies and audits.', options: ['Governance, risk and compliance', 'Malware reverse engineer', 'Network technician', 'Red teamer'], correctIndex: 0, explanation: 'GRC uses legal and analytical skills.' },
        { context: 'Chloe', prompt: 'A web developer who wants to move into security without leaving code behind.', options: ['Application security engineer', 'Physical security guard', 'SOC Tier 1 only', 'CISO immediately'], correctIndex: 0, explanation: 'AppSec builds directly on development skills.' },
        { context: 'Dev', prompt: 'Has no experience but wants a first job in 12 months. What is the best plan?', options: ['Wait for a degree', 'Entry cert (e.g. Security+ or ISC2 CC), a home SIEM lab, CTFs and published write-ups, then apply for SOC roles', 'Buy expensive tools', 'Hack a company to get noticed'], correctIndex: 1, explanation: 'Certificates plus visible hands-on evidence is the proven route. Hacking without permission is a crime.' },
        { context: 'Staying current', prompt: 'Which habit best keeps your skills current?', options: ['Reading one book once', 'Following NCSC/CISA advisories weekly and practising regularly', 'Avoiding the news', 'Only memorising acronyms'], correctIndex: 1, explanation: 'Regular, current reading and practice keep skills sharp.' },
      ],
    },
    badge: { name: 'Cyber Pro', description: 'Completed Module 20: Careers and your next steps' },
    sources: [
      'UK Cyber Security Council – Cyber Career Framework (ukcybersecuritycouncil.org.uk)',
      'NCSC – CyberFirst and Education & Skills (ncsc.gov.uk, OGL v3.0)',
      'CyBOK – Introduction and knowledge area map (cybok.org, OGL v3.0)',
    ],
  },
]
