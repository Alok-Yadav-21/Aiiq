/**
 * Free, openly available references used to write the cyber course, plus free
 * places to practise. Licences checked Dec 2026. Course text is our own writing
 * based on these sources, with credit in each module.
 */

export interface LibraryItem {
  title: string
  by: string
  url: string
  licence: string
  what: string
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'All levels'
}

export const LIBRARY: { heading: string; intro: string; items: LibraryItem[] }[] = [
  {
    heading: 'Core references (openly licensed)',
    intro: 'The main sources behind this course. Their licences allow reuse with credit.',
    items: [
      { title: 'CyBOK: The Cyber Security Body of Knowledge (v1.1)', by: 'University of Bristol / NCSC', url: 'https://www.cybok.org/knowledgebase1_1/', licence: 'Open Government Licence v3.0', what: 'The complete map of cyber security in 21 knowledge areas, written by leading academics. The best free "textbook" for going deep.', level: 'Advanced' },
      { title: 'NCSC guidance', by: 'UK National Cyber Security Centre', url: 'https://www.ncsc.gov.uk/section/advice-guidance/all-topics', licence: 'Open Government Licence v3.0', what: 'Practical UK guidance for individuals, small businesses and large organisations: phishing, passwords, ransomware, cloud, logging and more.', level: 'All levels' },
      { title: 'OWASP Top 10:2025', by: 'OWASP Foundation', url: 'https://owasp.org/Top10/', licence: 'Creative Commons Attribution 3.0', what: 'The ten most critical web application security risks, with examples and prevention.', level: 'Intermediate' },
      { title: 'OWASP Cheat Sheet Series', by: 'OWASP Foundation', url: 'https://cheatsheetseries.owasp.org/', licence: 'Creative Commons BY-SA 4.0', what: 'Short, practical guides for developers: password storage, input validation, XSS, SQL injection, secrets and more.', level: 'Intermediate' },
      { title: 'OWASP Web Security Testing Guide', by: 'OWASP Foundation', url: 'https://owasp.org/www-project-web-security-testing-guide/', licence: 'Creative Commons BY-SA 4.0', what: 'The professional methodology for testing web applications.', level: 'Advanced' },
      { title: 'NIST Cybersecurity Framework 2.0', by: 'US National Institute of Standards and Technology', url: 'https://www.nist.gov/cyberframework', licence: 'US government work (public domain)', what: 'The six functions (Govern, Identify, Protect, Detect, Respond, Recover) used worldwide to organise security programmes.', level: 'Intermediate' },
      { title: 'NIST Special Publications (SP 800 series)', by: 'NIST', url: 'https://csrc.nist.gov/publications/sp800', licence: 'US government work (public domain)', what: 'Detailed guides, including SP 800-61 (incident response), SP 800-63B (authentication) and SP 800-207 (zero trust).', level: 'Advanced' },
      { title: 'MITRE ATT&CK®', by: 'The MITRE Corporation', url: 'https://attack.mitre.org/', licence: 'Free to use and reproduce with attribution (MITRE terms of use)', what: 'A knowledge base of real attacker tactics and techniques, used by defenders everywhere.', level: 'Advanced' },
      { title: 'CISA resources and #StopRansomware guide', by: 'US Cybersecurity and Infrastructure Security Agency', url: 'https://www.cisa.gov/resources-tools', licence: 'US government work (public domain)', what: 'Advisories, the Known Exploited Vulnerabilities catalogue and practical guides.', level: 'All levels' },
      { title: 'Computer Misuse Act 1990 and UK GDPR guidance', by: 'legislation.gov.uk and the ICO', url: 'https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/', licence: 'Open Government Licence v3.0', what: 'The UK law behind hacking offences and data protection.', level: 'Intermediate' },
    ],
  },
  {
    heading: 'Free books to read online',
    intro: 'Published free by their authors. Check each site for its exact terms before copying anything.',
    items: [
      { title: 'Security Engineering (2nd edition)', by: 'Ross Anderson', url: 'https://www.cl.cam.ac.uk/~rja14/book.html', licence: 'Free to read online from the author', what: 'A classic on building dependable systems, from passwords to banking and hardware.', level: 'Advanced' },
      { title: 'A Graduate Course in Applied Cryptography', by: 'Dan Boneh and Victor Shoup', url: 'https://toc.cryptobook.us/', licence: 'Free PDF from the authors', what: 'Rigorous, modern cryptography for those who want the maths.', level: 'Advanced' },
      { title: 'The Linux Command Line', by: 'William Shotts', url: 'https://linuxcommand.org/tlcl.php', licence: 'Free download (Creative Commons)', what: 'Linux skills every security analyst and pentester needs.', level: 'Beginner' },
    ],
  },
  {
    heading: 'Free places to practise legally',
    intro: 'Hands-on labs where attacking is allowed. Never practise on systems you do not own or have permission to test.',
    items: [
      { title: 'PortSwigger Web Security Academy', by: 'PortSwigger', url: 'https://portswigger.net/web-security', licence: 'Free account', what: 'Hundreds of free web hacking labs with clear explanations.', level: 'Intermediate' },
      { title: 'picoCTF', by: 'Carnegie Mellon University', url: 'https://picoctf.org/', licence: 'Free', what: 'Beginner-friendly capture-the-flag challenges with a learning gym.', level: 'Beginner' },
      { title: 'OverTheWire wargames', by: 'OverTheWire community', url: 'https://overthewire.org/wargames/', licence: 'Free', what: 'Start with "Bandit" to learn Linux and security basics through puzzles.', level: 'Beginner' },
      { title: 'OWASP Juice Shop', by: 'OWASP Foundation', url: 'https://owasp.org/www-project-juice-shop/', licence: 'Open source (MIT)', what: 'A deliberately insecure web shop to hack on your own computer.', level: 'Intermediate' },
      { title: 'TryHackMe and Hack The Box (free tiers)', by: 'TryHackMe / Hack The Box', url: 'https://tryhackme.com/', licence: 'Free tier available', what: 'Guided rooms and machines covering defence and attack.', level: 'All levels' },
      { title: 'Cisco Networking Academy: Introduction to Cybersecurity', by: 'Cisco', url: 'https://www.netacad.com/courses/introduction-to-cybersecurity', licence: 'Free course', what: 'A short, free introductory course with a certificate of completion.', level: 'Beginner' },
    ],
  },
  {
    heading: 'Careers in the UK',
    intro: 'Where to plan your next step.',
    items: [
      { title: 'UK Cyber Security Council: Cyber Career Framework', by: 'UK Cyber Security Council', url: 'https://www.ukcybersecuritycouncil.org.uk/qualifications-and-careers/careers-route-map/', licence: 'Free', what: 'Roles, skills and routes into each cyber specialism.', level: 'All levels' },
      { title: 'CyberFirst', by: 'NCSC', url: 'https://www.ncsc.gov.uk/cyberfirst/overview', licence: 'Free', what: 'Bursaries, courses and competitions for young people.', level: 'Beginner' },
    ],
  },
]
