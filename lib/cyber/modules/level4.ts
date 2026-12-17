import type { CyberModule } from '../course'

/** Level 4: Defender's toolkit. */
export const LEVEL_4: CyberModule[] = [
  {
    slug: 'web-application-security',
    number: 13,
    level: 4,
    title: 'Web application security (OWASP Top 10)',
    summary: 'The ten most critical web application risks from the OWASP Top 10:2025, with real code showing injection, broken access control and more.',
    minutes: 35,
    topic: 'Web security',
    objectives: [
      'Name the ten OWASP Top 10:2025 risk categories',
      'Explain SQL injection and cross-site scripting (XSS) and how to prevent them',
      'Recognise broken access control and security misconfiguration',
      'Describe software supply chain risk',
    ],
    sections: [
      {
        heading: 'The OWASP Top 10:2025',
        blocks: [
          { type: 'p', text: 'OWASP (the Open Worldwide Application Security Project) is a non-profit community that publishes free, openly licensed security guidance. Its Top 10 is the best-known awareness list of web application risks, updated from real-world data. The 2025 edition is:' },
          {
            type: 'list',
            items: [
              'A01 Broken Access Control: users can act outside their permissions (e.g. view other users\' data).',
              'A02 Security Misconfiguration: default accounts, verbose errors, open cloud storage, missing security headers.',
              'A03 Software Supply Chain Failures: vulnerable or malicious dependencies, compromised build pipelines.',
              'A04 Cryptographic Failures: sensitive data sent or stored without proper encryption, weak algorithms.',
              'A05 Injection: untrusted input interpreted as code or commands (SQL, OS commands, XSS).',
              'A06 Insecure Design: missing security controls at the design stage, such as no rate limiting on password resets.',
              'A07 Authentication Failures: credential stuffing allowed, weak password rules, poor session handling.',
              'A08 Software or Data Integrity Failures: trusting updates, plugins or data without verifying them.',
              'A09 Security Logging & Alerting Failures: attacks are not recorded or nobody is alerted.',
              'A10 Mishandling of Exceptional Conditions: errors and edge cases that leave systems in an insecure state ("fail open").',
            ],
          },
        ],
      },
      {
        heading: 'Injection: SQL injection and XSS',
        blocks: [
          { type: 'p', text: 'SQL injection happens when user input is pasted straight into a database query. Typing \' OR \'1\'=\'1 into a login form can change the meaning of the query so it returns every user. The fix is parameterised queries (prepared statements), where input is always treated as data, never as SQL. ORMs such as Prisma do this by default.' },
          { type: 'example', title: 'Vulnerable vs safe', text: 'Vulnerable: db.query("SELECT * FROM users WHERE email = \'" + email + "\'"). Safe: db.query("SELECT * FROM users WHERE email = $1", [email]).' },
          { type: 'p', text: 'Cross-site scripting (XSS) is injection into a web page: an attacker gets their JavaScript to run in other users\' browsers, for example via a comment containing a <script> tag. Prevent it by encoding output (React does this automatically unless you use dangerouslySetInnerHTML), validating input, and adding a Content Security Policy.' },
        ],
      },
      {
        heading: 'Access control and misconfiguration',
        blocks: [
          { type: 'p', text: 'Broken access control has topped the list since 2021. Always check on the server that the current user is allowed to perform this action on this specific record. Hiding a button in the user interface is not access control.' },
          {
            type: 'list',
            items: [
              'Deny by default; grant access explicitly.',
              'Check ownership of every record (no IDOR: insecure direct object references).',
              'Remove default accounts, sample apps and debug pages from production.',
              'Show generic error messages to users and log the details privately.',
              'Set security headers: Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options.',
            ],
          },
        ],
      },
      {
        heading: 'Supply chain and integrity',
        blocks: [
          { type: 'p', text: 'Modern apps include hundreds of open-source packages. Attackers publish look-alike packages (typosquatting), take over abandoned ones, or compromise a maintainer\'s account. The 2024 xz-utils backdoor showed a patient attacker spending years gaining maintainer trust.' },
          {
            type: 'list',
            items: [
              'Use lock files and pin versions; review new dependencies before adding them.',
              'Run dependency scanning (npm audit, Dependabot) and keep a software bill of materials (SBOM).',
              'Protect build pipelines and publishing accounts with MFA.',
              'Verify signatures and checksums of downloads and updates.',
            ],
          },
        ],
      },
    ],
    takeaways: [
      'Broken access control is the number one web risk: check permissions on the server for every record.',
      'Parameterised queries stop SQL injection; output encoding and CSP stop XSS.',
      'Misconfiguration and supply chain failures are now top-three risks.',
      'The OWASP Top 10 and Cheat Sheet Series are free, openly licensed references.',
    ],
    flashcards: [
      { front: 'OWASP A01:2025', back: 'Broken Access Control.' },
      { front: 'SQL injection fix', back: 'Parameterised queries (prepared statements).' },
      { front: 'XSS', back: 'Cross-site scripting: attacker-controlled script runs in other users\' browsers.' },
      { front: 'IDOR', back: 'Insecure direct object reference: accessing records by changing an ID without an ownership check.' },
      { front: 'Typosquatting (packages)', back: 'Publishing malicious packages with names similar to popular ones.' },
      { front: 'SBOM', back: 'Software bill of materials: a list of every component in your software.' },
      { front: 'Content Security Policy', back: 'A browser header limiting where scripts can load from, reducing XSS impact.' },
      { front: 'Fail open', back: 'An error that leaves a system in an insecure state, e.g. granting access when a check crashes.' },
    ],
    activity: {
      kind: 'scenarios',
      title: 'Code review: find the flaw',
      intro: 'You are reviewing pull requests. Identify the OWASP risk in each snippet.',
      rounds: [
        { context: 'Login handler', code: 'const q = "SELECT * FROM users WHERE email=\'" + req.body.email +\n          "\' AND password=\'" + req.body.password + "\'"\nconst user = await db.raw(q)', prompt: 'What is the main vulnerability?', options: ['Cross-site scripting', 'SQL injection (A05 Injection)', 'Supply chain failure', 'Nothing, it is fine'], correctIndex: 1, explanation: 'Input is concatenated into SQL. Use parameterised queries. (Storing plain passwords is a second problem!)' },
        { context: 'API route', code: 'app.get("/api/orders/:id", requireLogin, async (req, res) => {\n  const order = await Order.findById(req.params.id)\n  res.json(order)\n})', prompt: 'What is missing?', options: ['A check that the order belongs to the logged-in user', 'A bigger font', 'Gzip compression', 'A loading spinner'], correctIndex: 0, explanation: 'Login is checked but ownership is not: any user can read any order. Broken access control (A01).' },
        { context: 'Comment component', code: '<div dangerouslySetInnerHTML={{ __html: comment.body }} />', prompt: 'Which attack does this enable?', options: ['Stored XSS', 'DDoS', 'SIM swap', 'Credential stuffing'], correctIndex: 0, explanation: 'User HTML is rendered unescaped, so a comment containing script runs for every reader. Render as text or sanitise.' },
        { context: 'Error page in production', code: 'PrismaClientKnownRequestError: Invalid `prisma.user.findUnique()`\n  at /var/www/app/lib/auth.ts:42\n  DATABASE_URL=postgres://admin:S3cret@db.internal:5432/prod', prompt: 'Which category is this?', options: ['Security Misconfiguration (verbose errors leaking secrets)', 'Insecure Design', 'Broken Access Control', 'Injection'], correctIndex: 0, explanation: 'Stack traces and secrets must never reach users. Log privately, show a generic message.' },
        { context: 'package.json diff', code: '-  "react-dom": "^19.0.0"\n+  "raect-dom": "^19.0.0"', prompt: 'What should worry you?', options: ['Nothing', 'A typosquatted package name: a likely supply chain attack', 'The version number is too high', 'React is insecure'], correctIndex: 1, explanation: '"raect-dom" is not the real package. Typosquats often run malicious install scripts.' },
        { context: 'Auth middleware', code: 'try {\n  verifyToken(req)\n} catch (e) {\n  console.log(e)\n}\nnext()  // continue to the route', prompt: 'What is wrong?', options: ['It fails open: an invalid token still reaches the route', 'It logs too little', 'It is too slow', 'Nothing'], correctIndex: 0, explanation: 'On error it carries on anyway. Exceptional conditions must fail closed (A10).' },
      ],
    },
    badge: { name: 'AppSec Apprentice', description: 'Completed Module 13: Web application security' },
    sources: [
      'OWASP Top 10:2025 (owasp.org, Creative Commons Attribution 3.0)',
      'OWASP Cheat Sheet Series – SQL Injection, XSS, Access Control (owasp.org, CC BY-SA 4.0)',
      'CyBOK – Web & Mobile Security Knowledge Area (cybok.org, OGL v3.0)',
    ],
  },
  {
    slug: 'vulnerabilities-and-patching',
    number: 14,
    level: 4,
    title: 'Vulnerabilities, CVEs and patching',
    summary: 'How vulnerabilities are found, named and scored (CVE, CVSS, KEV), what a zero-day is, and how organisations decide what to patch first.',
    minutes: 25,
    topic: 'Vulnerability management',
    objectives: [
      'Explain the terms vulnerability, exploit, zero-day and patch',
      'Read a CVE identifier and a CVSS score',
      'Prioritise patches using severity, exploitation and exposure',
      'Describe the vulnerability-management cycle',
    ],
    sections: [
      {
        heading: 'Key words',
        blocks: [
          {
            type: 'list',
            items: [
              'Vulnerability: a weakness that could be exploited.',
              'Exploit: code or a technique that takes advantage of a vulnerability.',
              'Patch: an update that fixes it.',
              'Zero-day: a vulnerability attackers exploit before the vendor has released a fix (the defenders have had "zero days").',
              'N-day: a known, already-patched vulnerability that attackers exploit on systems that have not updated. Most real attacks use these.',
            ],
          },
        ],
      },
      {
        heading: 'CVE, CVSS and KEV',
        blocks: [
          { type: 'p', text: 'CVE (Common Vulnerabilities and Exposures) gives each publicly known vulnerability an ID such as CVE-2021-44228 (Log4Shell). The year is when the ID was reserved, not necessarily when the bug was found.' },
          { type: 'p', text: 'CVSS (Common Vulnerability Scoring System) rates technical severity from 0 to 10: Low (0.1–3.9), Medium (4–6.9), High (7–8.9), Critical (9–10). It considers how the attack is delivered, how complex it is, whether privileges or user interaction are needed, and the impact on confidentiality, integrity and availability.' },
          { type: 'p', text: 'CISA\'s Known Exploited Vulnerabilities (KEV) catalogue lists vulnerabilities confirmed to be exploited in the wild. EPSS estimates the probability a CVE will be exploited soon. Together they help you focus on what attackers actually use.' },
          { type: 'example', title: 'Log4Shell', text: 'In December 2021 a flaw in the popular Java logging library Log4j let attackers run code just by getting an application to log a crafted string. It scored CVSS 10.0, was exploited within hours, and teams worldwide spent weeks finding every place Log4j was hidden inside other software. It showed why an SBOM matters.' },
        ],
      },
      {
        heading: 'Prioritising patches',
        blocks: [
          {
            type: 'list',
            items: [
              'Is it on the KEV list or being actively exploited? Patch first.',
              'Is the system exposed to the internet? Higher priority.',
              'What is the CVSS severity and what data or service does the system hold?',
              'If you cannot patch yet, apply a mitigation: disable the feature, add a firewall rule, or isolate the system.',
            ],
          },
          { type: 'tip', text: 'UK Cyber Essentials requires critical and high-risk security updates to be installed within 14 days of release.' },
        ],
      },
      {
        heading: 'The vulnerability-management cycle',
        blocks: [
          {
            type: 'list',
            items: [
              'Inventory: you cannot protect what you do not know you have.',
              'Discover: scanners, vendor advisories, penetration tests and bug reports.',
              'Prioritise: by exploitation, exposure and impact.',
              'Remediate: patch, reconfigure or mitigate.',
              'Verify: rescan to confirm the fix worked, then repeat continuously.',
            ],
          },
        ],
      },
    ],
    takeaways: [
      'Most attacks use known, already-patched vulnerabilities.',
      'CVE names a vulnerability; CVSS rates severity; KEV says it is being exploited.',
      'Prioritise actively exploited, internet-facing systems first.',
      'Vulnerability management is a continuous cycle starting with an inventory.',
    ],
    flashcards: [
      { front: 'Zero-day', back: 'A vulnerability exploited before a patch exists.' },
      { front: 'CVE', back: 'A unique public ID for a known vulnerability.' },
      { front: 'CVSS 9.0–10.0', back: 'Critical severity.' },
      { front: 'CISA KEV', back: 'Catalogue of vulnerabilities known to be exploited in the wild.' },
      { front: 'EPSS', back: 'Exploit Prediction Scoring System: probability a CVE is exploited soon.' },
      { front: 'Log4Shell', back: 'CVE-2021-44228, a critical remote code execution flaw in Log4j.' },
      { front: 'Cyber Essentials patch window', back: '14 days for critical and high-risk updates.' },
    ],
    activity: {
      kind: 'scenarios',
      title: 'Patch triage',
      intro: 'You have limited time this week. Decide what to fix first.',
      rounds: [
        { context: 'Two findings', code: 'A: CVE on internal printer, CVSS 9.1, no known exploit\nB: CVE on internet-facing VPN, CVSS 8.6, listed in CISA KEV', prompt: 'Which do you patch first?', options: ['A, because its score is higher', 'B, because it is internet-facing and actively exploited', 'Neither', 'Whichever is cheaper'], correctIndex: 1, explanation: 'Active exploitation and internet exposure outweigh a slightly higher CVSS score.' },
        { context: 'No patch yet', prompt: 'A zero-day is announced in a file-sharing app you run on the internet. No patch exists. What do you do?', options: ['Wait for the patch', 'Apply the vendor mitigation or take it off the internet, and watch the logs for exploitation', 'Delete the logs', 'Post about it on social media'], correctIndex: 1, explanation: 'Mitigate and monitor until a patch arrives.' },
        { context: 'Reading a CVE', prompt: 'What does the "2021" in CVE-2021-44228 mean?', options: ['The CVSS score', 'The year the CVE ID was reserved', 'The number of affected systems', 'The patch version'], correctIndex: 1, explanation: 'The year part is when the ID was assigned or reserved.' },
        { context: 'Inventory', prompt: 'A new library vulnerability is announced. Why does an SBOM help?', options: ['It makes the software faster', 'It tells you instantly which of your applications include the vulnerable library', 'It patches automatically', 'It is a legal requirement everywhere'], correctIndex: 1, explanation: 'Knowing what is inside your software turns weeks of searching into minutes.' },
        { context: 'CVSS', prompt: 'A CVSS score of 5.4 is rated as…', options: ['Low', 'Medium', 'High', 'Critical'], correctIndex: 1, explanation: 'Medium is 4.0–6.9.' },
      ],
    },
    badge: { name: 'Patch Commander', description: 'Completed Module 14: Vulnerabilities, CVEs and patching' },
    sources: [
      'CISA – Known Exploited Vulnerabilities Catalog (cisa.gov, US public domain)',
      'FIRST – CVSS v4.0 Specification (first.org)',
      'NCSC – Vulnerability management guidance; Cyber Essentials requirements (ncsc.gov.uk, OGL v3.0)',
      'MITRE CVE Program (cve.org)',
    ],
  },
  {
    slug: 'threat-intelligence-and-attack',
    number: 15,
    level: 4,
    title: 'Threat actors and attack frameworks',
    summary: 'Who attacks and why, the Cyber Kill Chain, MITRE ATT&CK tactics and techniques, and indicators of compromise.',
    minutes: 30,
    topic: 'Threat intelligence',
    objectives: [
      'Describe the main types of threat actor and their motives',
      'Walk through the Cyber Kill Chain',
      'Map attacker behaviour to MITRE ATT&CK tactics',
      'Distinguish indicators of compromise from TTPs',
    ],
    sections: [
      {
        heading: 'Who attacks, and why',
        blocks: [
          {
            type: 'list',
            items: [
              'Cyber criminals: money, through ransomware, fraud, data theft and selling access. By far the most common.',
              'Nation-state groups (often called APTs, advanced persistent threats): espionage, disruption or influence, with time and resources.',
              'Hacktivists: political or social causes; DDoS and defacements.',
              'Insiders: employees or contractors, malicious or careless.',
              'Script kiddies: low-skilled attackers using ready-made tools.',
            ],
          },
          { type: 'p', text: 'Threat intelligence is information about these actors and their methods that helps you make better defensive decisions. It comes in strategic (trends for leaders), operational (campaigns), tactical (TTPs) and technical (indicators) forms.' },
        ],
      },
      {
        heading: 'The Cyber Kill Chain',
        blocks: [
          { type: 'p', text: 'Lockheed Martin\'s Cyber Kill Chain describes seven stages of an intrusion. Its message for defenders: the earlier you break the chain, the cheaper the incident.' },
          {
            type: 'list',
            items: [
              'Reconnaissance: researching the target (staff on LinkedIn, exposed services).',
              'Weaponisation: preparing a payload, such as a malicious document.',
              'Delivery: email, website, USB.',
              'Exploitation: triggering the code.',
              'Installation: establishing persistence.',
              'Command and control: remote control channel.',
              'Actions on objectives: theft, encryption, sabotage.',
            ],
          },
        ],
      },
      {
        heading: 'MITRE ATT&CK',
        blocks: [
          { type: 'p', text: 'MITRE ATT&CK is a free, globally used knowledge base of real attacker behaviour. Tactics are the attacker\'s goals (the "why"); techniques are how they achieve them (the "how"). Each technique has an ID, such as T1566 Phishing.' },
          {
            type: 'list',
            items: [
              'Reconnaissance and Resource Development',
              'Initial Access (e.g. T1566 Phishing, T1190 Exploit Public-Facing Application)',
              'Execution and Persistence',
              'Privilege Escalation and Defense Evasion',
              'Credential Access (e.g. T1110 Brute Force)',
              'Discovery and Lateral Movement',
              'Collection, Command and Control, Exfiltration',
              'Impact (e.g. T1486 Data Encrypted for Impact, which is ransomware)',
            ],
          },
          { type: 'tip', text: 'Defenders use ATT&CK to check detection coverage: "Which of these techniques would we actually notice?"' },
        ],
      },
      {
        heading: 'Indicators and the Pyramid of Pain',
        blocks: [
          { type: 'p', text: 'Indicators of compromise (IOCs) are clues that an attack happened: file hashes, malicious IP addresses and domains. They are useful but attackers change them easily. The "Pyramid of Pain" model notes that detecting an attacker\'s tools and TTPs (tactics, techniques and procedures) hurts them far more, because behaviour is much harder to change than an IP address.' },
        ],
      },
    ],
    takeaways: [
      'Most attackers are criminals motivated by money.',
      'Break the kill chain as early as possible.',
      'ATT&CK tactics are the why, techniques are the how.',
      'Detecting behaviour (TTPs) beats chasing indicators that change daily.',
    ],
    flashcards: [
      { front: 'APT', back: 'Advanced persistent threat: a well-resourced, long-term attacker, often state-backed.' },
      { front: 'TTPs', back: 'Tactics, techniques and procedures: how an attacker operates.' },
      { front: 'IOC', back: 'Indicator of compromise: a clue such as a malicious hash, IP or domain.' },
      { front: 'ATT&CK tactic vs technique', back: 'Tactic = the goal (why); technique = the method (how).' },
      { front: 'T1566', back: 'MITRE ATT&CK technique: Phishing.' },
      { front: 'T1486', back: 'MITRE ATT&CK technique: Data Encrypted for Impact (ransomware).' },
      { front: 'Lateral movement', back: 'Moving from one compromised system to others in the network.' },
    ],
    activity: {
      kind: 'scenarios',
      title: 'Map it to ATT&CK',
      intro: 'Each observation comes from a real-style incident. Pick the ATT&CK tactic it belongs to.',
      rounds: [
        { context: 'Observation', prompt: 'Staff receive a fake invoice email with a malicious attachment.', options: ['Initial Access', 'Exfiltration', 'Impact', 'Discovery'], correctIndex: 0, explanation: 'Phishing (T1566) is an Initial Access technique.' },
        { context: 'Observation', prompt: 'The attacker runs a tool that dumps saved passwords from memory on the compromised PC.', options: ['Credential Access', 'Reconnaissance', 'Impact', 'Initial Access'], correctIndex: 0, explanation: 'Stealing credentials is the Credential Access tactic.' },
        { context: 'Observation', prompt: 'Using the stolen admin password, the attacker logs into a file server over Remote Desktop.', options: ['Lateral Movement', 'Persistence', 'Exfiltration', 'Resource Development'], correctIndex: 0, explanation: 'Moving to another system with valid credentials is Lateral Movement.' },
        { context: 'Observation', prompt: '40 GB of files are uploaded to a cloud storage account the attacker controls.', options: ['Exfiltration', 'Execution', 'Discovery', 'Defense Evasion'], correctIndex: 0, explanation: 'Stealing data out of the network is Exfiltration.' },
        { context: 'Observation', prompt: 'The attacker deletes Windows event logs and disables antivirus.', options: ['Defense Evasion', 'Impact', 'Initial Access', 'Collection'], correctIndex: 0, explanation: 'Hiding activity and disabling security tools is Defense Evasion.' },
        { context: 'Observation', prompt: 'All servers display a ransom note and files are encrypted.', options: ['Impact', 'Discovery', 'Credential Access', 'Reconnaissance'], correctIndex: 0, explanation: 'T1486 Data Encrypted for Impact belongs to the Impact tactic.' },
      ],
    },
    badge: { name: 'Threat Tracker', description: 'Completed Module 15: Threat actors and attack frameworks' },
    sources: [
      'MITRE ATT&CK® (attack.mitre.org, free to use with attribution under MITRE\'s terms of use)',
      'Lockheed Martin – The Cyber Kill Chain (public white paper)',
      'NCSC – Threat reports and Annual Review (ncsc.gov.uk, OGL v3.0)',
      'CyBOK – Adversarial Behaviours Knowledge Area (cybok.org, OGL v3.0)',
    ],
  },
  {
    slug: 'security-operations-and-logs',
    number: 16,
    level: 4,
    title: 'Security operations and log analysis',
    summary: 'Inside a Security Operations Centre: logs, SIEM, alerts, triage and threat hunting, with a hands-on log investigation.',
    minutes: 30,
    topic: 'Security operations',
    objectives: [
      'Describe what a SOC does and the analyst tiers',
      'Explain logs, SIEM, EDR and alerts',
      'Recognise brute-force, password-spraying and impossible-travel patterns in logs',
      'Triage an alert as true or false positive',
    ],
    sections: [
      {
        heading: 'The Security Operations Centre',
        blocks: [
          { type: 'p', text: 'A Security Operations Centre (SOC) is the team that monitors an organisation around the clock, investigates alerts and responds to incidents. Tier 1 analysts triage alerts, Tier 2 investigate deeper, and Tier 3 hunt for hidden threats and tune detections. Many graduates start their career here.' },
        ],
      },
      {
        heading: 'Logs, SIEM and EDR',
        blocks: [
          {
            type: 'list',
            items: [
              'Logs: time-stamped records of events, such as logins, file access, firewall decisions and web requests.',
              'SIEM (security information and event management): collects logs from everywhere, correlates them and raises alerts (examples include Microsoft Sentinel, Splunk, and the open-source Wazuh and Elastic).',
              'EDR (endpoint detection and response): an agent on each laptop and server that records behaviour and can isolate a machine.',
              'Detection rules: logic such as "10 failed logins then a success from a new country within 5 minutes".',
              'SOAR: automation playbooks, for example disabling an account automatically when a rule fires.',
            ],
          },
          { type: 'tip', text: 'Accurate clocks matter. If systems disagree on the time, building an incident timeline becomes very hard. Use NTP and record time zones (ideally UTC).' },
        ],
      },
      {
        heading: 'Patterns worth knowing',
        blocks: [
          {
            type: 'list',
            items: [
              'Brute force: many password guesses against one account.',
              'Password spraying: one or two common passwords tried against many accounts, to stay under lockout limits.',
              'Credential stuffing: leaked email/password pairs tried across many accounts.',
              'Impossible travel: the same account logs in from London and, 10 minutes later, from another continent.',
              'Beaconing: a machine contacting an unknown domain at regular intervals.',
              'Unusual admin activity: new admin accounts, disabled logging, mass file downloads at 3 a.m.',
            ],
          },
        ],
      },
      {
        heading: 'Triage: true or false positive?',
        blocks: [
          { type: 'p', text: 'Most alerts are not attacks. A false positive is an alert on harmless activity; a false negative is a real attack that raised no alert, which is worse. Good triage asks: Is the activity expected for this user? Is there supporting evidence elsewhere? What is the potential impact? Then document the decision.' },
          { type: 'example', title: 'Impossible travel, explained', text: 'An alert shows a student logging in from Manchester and then Amsterdam. Checking further shows the Amsterdam IP belongs to the university\'s VPN provider. False positive, closed with a note, and the rule is tuned to exclude that VPN range.' },
        ],
      },
    ],
    takeaways: [
      'A SOC monitors, triages, investigates and responds around the clock.',
      'SIEM correlates logs from many sources; EDR watches endpoints.',
      'Spraying = few passwords, many accounts; brute force = many passwords, one account.',
      'Always look for supporting evidence before calling an alert an incident.',
    ],
    flashcards: [
      { front: 'SIEM', back: 'Collects and correlates logs from many systems to raise alerts.' },
      { front: 'EDR', back: 'Endpoint detection and response: monitors and responds on individual devices.' },
      { front: 'Password spraying', back: 'Trying a few common passwords against many accounts.' },
      { front: 'False positive', back: 'An alert triggered by harmless activity.' },
      { front: 'False negative', back: 'A real attack that did not trigger an alert.' },
      { front: 'Impossible travel', back: 'Logins from places too far apart for the time between them.' },
      { front: 'Threat hunting', back: 'Proactively searching for attackers who evaded existing alerts.' },
    ],
    activity: {
      kind: 'log-hunt',
      title: 'Log investigation',
      intro: 'You are a Tier 1 SOC analyst. Tap every log line that deserves investigation, then check your answers.',
      source: 'auth.log · student-portal · 17 Dec (times in UTC)',
      lines: [
        { id: 'l1', text: '08:58:12 LOGIN_SUCCESS user=a.khan ip=81.2.69.142 (Manchester, GB) mfa=passkey', suspicious: false, why: 'Normal login from the UK with a passkey.' },
        { id: 'l2', text: '09:01:03 LOGIN_FAIL user=j.smith ip=185.220.101.7 (DE) reason=bad_password', suspicious: true, why: 'First of many failures from the same foreign IP against different users: password spraying.' },
        { id: 'l3', text: '09:01:04 LOGIN_FAIL user=l.chen ip=185.220.101.7 (DE) reason=bad_password', suspicious: true, why: 'Same IP, different user, one second later.' },
        { id: 'l4', text: '09:01:05 LOGIN_FAIL user=r.patel ip=185.220.101.7 (DE) reason=bad_password', suspicious: true, why: 'Continues the spray pattern.' },
        { id: 'l5', text: '09:01:06 LOGIN_SUCCESS user=m.obi ip=185.220.101.7 (DE) mfa=none', suspicious: true, why: 'The spray succeeded on an account without MFA. Highest priority: disable the account and investigate.' },
        { id: 'l6', text: '09:03:41 LOGIN_FAIL user=s.jones ip=81.2.69.200 (Leeds, GB) reason=bad_password', suspicious: false, why: 'A single typo from a normal UK address is everyday noise.' },
        { id: 'l7', text: '09:04:10 LOGIN_SUCCESS user=s.jones ip=81.2.69.200 (Leeds, GB) mfa=totp', suspicious: false, why: 'The same user succeeds straight after, with MFA.' },
        { id: 'l8', text: '09:07:22 MAIL_RULE_CREATED user=m.obi rule="forward all to xk91@protonmail.com"', suspicious: true, why: 'Attackers create forwarding rules to keep reading mail after a password reset.' },
        { id: 'l9', text: '09:15:00 BACKUP_COMPLETED job=nightly-db status=ok', suspicious: false, why: 'Scheduled job completing normally.' },
        { id: 'l10', text: '09:16:30 LOGIN_SUCCESS user=a.khan ip=103.21.244.9 (SG) mfa=none', suspicious: true, why: 'Impossible travel: Manchester at 08:58, Singapore 18 minutes later, and no MFA this time.' },
      ],
    },
    badge: { name: 'SOC Analyst', description: 'Completed Module 16: Security operations and log analysis' },
    sources: [
      'NCSC – Introduction to logging for security purposes (ncsc.gov.uk, OGL v3.0)',
      'NIST SP 800-92 – Guide to Computer Security Log Management (nist.gov, US public domain)',
      'CyBOK – Security Operations & Incident Management Knowledge Area (cybok.org, OGL v3.0)',
      'MITRE ATT&CK® T1110.003 Password Spraying (attack.mitre.org)',
    ],
  },
]
