// Server-only module: import it only from API routes, never from client components.

/**
 * Cyber course quizzes. Server-only: the GET endpoint strips correctIndex and
 * explanation, which are only returned after the quiz is submitted.
 */

export interface CyberQuizQuestion {
  id: string
  type: 'mcq' | 'true_false' | 'scenario'
  prompt: string
  scenario?: string
  options: string[]
  correctIndex: number
  explanation: string
}

import { QUIZZES_L2_L3 } from './quiz-bank/levels-2-3'
import { QUIZZES_L4_L5 } from './quiz-bank/levels-4-5'

const TF = ['True', 'False']

const LEVEL_1_QUIZZES: Record<string, CyberQuizQuestion[]> = {
  'cyber-security-and-you': [
    { id: 'm1q1', type: 'mcq', prompt: 'Why are university students an attractive target for online criminals?', options: ['They usually have large savings', 'They open many new accounts and receive predictable payments, so scams feel believable', "Universities publish students' passwords", 'Students are only targeted by people they know'], correctIndex: 1, explanation: 'New accounts, loan instalments, job and housing searches and public social media make generic scams look timely and real.' },
    { id: 'm1q2', type: 'mcq', prompt: 'Ransomware locks your laptop the night before a deadline. Which part of security has been broken?', options: ['Confidentiality', 'Integrity', 'Availability', 'Authentication'], correctIndex: 2, explanation: 'You cannot get to your work when you need it, so availability is broken.' },
    { id: 'm1q3', type: 'mcq', prompt: 'A scammer changes the bank details on an invoice your club is about to pay. Which part of security is that?', options: ['Integrity', 'Availability', 'Confidentiality', 'Encryption'], correctIndex: 0, explanation: 'The information was secretly altered, which breaks integrity.' },
    { id: 'm1q4', type: 'true_false', prompt: 'Most attacks on ordinary people rely on tricking the person rather than breaking the technology.', options: TF, correctIndex: 0, explanation: 'Social engineering (phishing, scams) is far easier than breaking well-protected systems.' },
    { id: 'm1q5', type: 'scenario', prompt: 'Which emotional levers is this message using?', scenario: 'You get a text: "FINAL WARNING: your student account will be closed in 2 hours unless you confirm your details here: [link]".', options: ['Reward and curiosity', 'Urgency and fear', 'Friendship and trust', 'None, it is a normal message'], correctIndex: 1, explanation: '"Final warning", "2 hours" and "account closed" create urgency and fear so you act before thinking.' },
    { id: 'm1q6', type: 'mcq', prompt: 'Which account should most definitely have its own strong, separate password?', options: ['A gaming forum', 'Your email', 'A recipe website', 'A newsletter sign-up'], correctIndex: 1, explanation: 'Email can reset the passwords of nearly all your other accounts.' },
    { id: 'm1q7', type: 'scenario', prompt: 'What is the safest way to check?', scenario: 'An email that looks like it is from your bank says there is a problem with a payment and gives a phone number to call.', options: ['Call the number in the email', 'Reply to the email asking if it is genuine', 'Open your banking app or call the number on the back of your card', 'Forward it to friends to ask'], correctIndex: 2, explanation: 'Always verify through a channel you already trust, never contact details supplied in the message.' },
    { id: 'm1q8', type: 'true_false', prompt: 'Installing software updates promptly is an important security habit.', options: TF, correctIndex: 0, explanation: 'Updates fix vulnerabilities that attackers actively exploit.' },
    { id: 'm1q9', type: 'mcq', prompt: 'Which of these is an example of malware?', options: ['A phishing text message', 'A cracked app that secretly steals your saved passwords', 'A weak password', 'A fake job advert'], correctIndex: 1, explanation: 'Malware is harmful software, often hidden in cracked apps, fake updates or attachments.' },
    { id: 'm1q10', type: 'scenario', prompt: 'What is this most likely to be?', scenario: 'An advert offers £500 a week to receive money into your bank account and transfer it on to others.', options: ['A legitimate part-time job', 'Money-mule recruitment, which is a crime', 'A student finance payment', 'A bank promotion'], correctIndex: 1, explanation: 'Moving money for others is money laundering. Students are actively targeted as money mules.' },
  ],
  'passwords-and-account-security': [
    { id: 'm2q1', type: 'mcq', prompt: 'What does the NCSC recommend for creating a strong password?', options: ['A single word with symbols, like P@ssw0rd!', 'Three random words', 'Your name and birth year', 'Eight random characters you change every month'], correctIndex: 1, explanation: 'Three random words are long, hard to guess and easy to remember.' },
    { id: 'm2q2', type: 'mcq', prompt: 'Which password is strongest?', options: ['Summer2025!', 'L1verp00l', 'kettle orbit pickle', 'Qwerty123'], correctIndex: 2, explanation: 'Length and unpredictability matter most. The others follow patterns that cracking tools try first.' },
    { id: 'm2q3', type: 'mcq', prompt: 'What is credential stuffing?', options: ['Choosing a very long password', 'Trying leaked email and password pairs from one breach on many other websites', 'Storing passwords in a browser', 'Guessing a password from your social media'], correctIndex: 1, explanation: 'Attackers automate login attempts using breached credentials, which works because people reuse passwords.' },
    { id: 'm2q4', type: 'true_false', prompt: 'A very strong password is safe to reuse on several websites.', options: TF, correctIndex: 1, explanation: 'If any one of those sites is breached, the password is exposed for all of them.' },
    { id: 'm2q5', type: 'true_false', prompt: 'The NCSC says saving passwords in your browser is a sensible way to manage them.', options: TF, correctIndex: 0, explanation: 'Browsers and password managers make unique, strong passwords practical.' },
    { id: 'm2q6', type: 'scenario', prompt: 'What should you do first?', scenario: 'You learn that a small shopping site you joined years ago has been breached. You used the same password for your email.', options: ['Nothing; you no longer use the shopping site', 'Change your email password (and anywhere else you used it) and turn on 2SV', 'Delete your email account', 'Wait to see if anything happens'], correctIndex: 1, explanation: 'Attackers will try that password on your email. Change it everywhere it was used and add 2-step verification.' },
    { id: 'm2q7', type: 'mcq', prompt: 'Why is "Biscuit2004" a poor password for someone whose dog Biscuit appears on Instagram?', options: ['It is too long', 'It uses personal information an attacker can find', 'It has no capital letters', 'It contains numbers'], correctIndex: 1, explanation: 'Pet names and years are easy to find on social media and are tried early by attackers.' },
    { id: 'm2q8', type: 'mcq', prompt: 'Which two things should you protect with your strongest passphrases?', options: ['Your email and your password manager or device', 'Your gaming and streaming accounts', 'Newsletter sign-ups', 'Wi-Fi and Bluetooth'], correctIndex: 0, explanation: 'Email resets other accounts, and the password manager holds all your other passwords.' },
    { id: 'm2q9', type: 'true_false', prompt: 'Changing "Summer2024" to "Summer2025" counts as creating a new, safe password.', options: TF, correctIndex: 1, explanation: 'Attackers try predictable variations of leaked passwords first.' },
    { id: 'm2q10', type: 'mcq', prompt: 'How can you find out whether your email address appeared in a known data breach?', options: ['Ask on social media', "Use a reputable breach-alert service or your password manager's breach warnings", 'Reply to a breach-warning email with your password', 'You cannot find out'], correctIndex: 1, explanation: 'Reputable services and password managers check breach lists. Never send your password to anyone to "check" it.' },
  ],
  'fake-websites-and-links': [
    { id: 'm3q1', type: 'mcq', prompt: 'In https://login.quickpaybank.co.uk/account, which part shows who owns the site?', options: ['login', 'quickpaybank.co.uk', '/account', 'https'], correctIndex: 1, explanation: 'The registered domain sits just before the first single "/".' },
    { id: 'm3q2', type: 'mcq', prompt: 'Who owns https://quickpaybank.co.uk.verify-now.net/login?', options: ['QuickPay Bank', 'verify-now.net', 'co.uk', 'Nobody'], correctIndex: 1, explanation: 'Reading from the right before the first "/", the domain is verify-now.net. "quickpaybank.co.uk" is just a subdomain.' },
    { id: 'm3q3', type: 'true_false', prompt: 'A padlock icon in the address bar means the website is genuine and safe.', options: TF, correctIndex: 1, explanation: 'The padlock only means the connection is encrypted. Most phishing sites have one too.' },
    { id: 'm3q4', type: 'mcq', prompt: 'Which address uses a character-swap trick to imitate streambox.com?', options: ['www.streambox.com', 'help.streambox.com', 'www.strearnbox.com', 'streambox.com/help'], correctIndex: 2, explanation: '"rn" looks like "m" at a glance, especially on a phone.' },
    { id: 'm3q5', type: 'mcq', prompt: 'How can you see where a link really goes on a phone before opening it?', options: ['Tap it quickly', 'Press and hold the link to preview the address', 'Screenshot it', 'You cannot'], correctIndex: 1, explanation: 'A long press shows the full address. On a computer, hover over the link.' },
    { id: 'm3q6', type: 'scenario', prompt: 'How many fake-shop warning signs are here?', scenario: 'An Instagram ad offers sold-out festival tickets at face value. The site only accepts bank transfer and has a countdown timer.', options: ['None', 'One', 'At least three: too-good offer, bank-transfer only, pressure', 'Only the timer matters'], correctIndex: 2, explanation: 'Too-good offers, payment methods that are hard to reverse, and pressure tactics are classic signs.' },
    { id: 'm3q7', type: 'mcq', prompt: 'Where should you forward a suspicious text message in the UK?', options: ['999', '7726', '101', "Your mobile provider's sales line"], correctIndex: 1, explanation: '7726 is free and lets mobile networks block scam senders.' },
    { id: 'm3q8', type: 'mcq', prompt: 'Where should you forward a suspicious email in the UK?', options: ['report@phishing.gov.uk', 'The sender', 'Your university lecturer', 'Nowhere, just delete it'], correctIndex: 0, explanation: "The NCSC's Suspicious Email Reporting Service analyses reports and takes scam sites down." },
    { id: 'm3q9', type: 'scenario', prompt: 'What is the safest action?', scenario: 'You get a text saying a parcel is waiting and you must pay a £1.45 redelivery fee via a link.', options: ['Pay, since it is only £1.45', "Check the delivery company's official website or app yourself, then report the text to 7726", 'Reply STOP', 'Click the link to see if it looks real'], correctIndex: 1, explanation: 'Small fees are used to steal full card details. Check independently and report.' },
    { id: 'm3q10', type: 'true_false', prompt: 'Paying by credit card can give extra protection in the UK compared with a bank transfer.', options: TF, correctIndex: 0, explanation: 'UK law gives extra protection for credit card purchases between £100 and £30,000. Bank transfers to strangers are very hard to recover.' },
  ],
  'privacy-and-digital-footprint': [
    { id: 'm4q1', type: 'mcq', prompt: 'What is a digital footprint?', options: ["Your device's battery usage", 'Everything about you that can be found online', 'Only the posts you delete', 'Your Wi-Fi password'], correctIndex: 1, explanation: 'It includes what you post and what others and apps record about you.' },
    { id: 'm4q2', type: 'mcq', prompt: 'Which post gives away a common security-question answer?', options: ['"Loving this sunny weather"', '"RIP Pickles, my first pet"', '"Exam season again"', '"Great film last night"'], correctIndex: 1, explanation: '"First pet\'s name" is one of the most common security questions.' },
    { id: 'm4q3', type: 'true_false', prompt: 'Posting "Off to Spain for two weeks tomorrow!" publicly can put your home at risk.', options: TF, correctIndex: 0, explanation: 'It tells anyone that your home will be empty and when. Post holiday photos after you return.' },
    { id: 'm4q4', type: 'mcq', prompt: 'Why should you never post a photo of a new bank card?', options: ['It makes the card expire', 'The number, expiry and security code can be used for fraud', 'Banks do not allow photos', 'It uses too much data'], correctIndex: 1, explanation: 'Card details in a photo can be used for online purchases immediately.' },
    { id: 'm4q5', type: 'mcq', prompt: 'What is the safest location setting for most apps?', options: ['Always allow', '"Only while using the app", or none if not needed', 'Allow for all apps by default', 'Share live location with everyone'], correctIndex: 1, explanation: 'Grant location only when a feature genuinely needs it, and only while in use.' },
    { id: 'm4q6', type: 'scenario', prompt: 'What should you do?', scenario: 'A torch (flashlight) app asks for access to your contacts and microphone.', options: ['Allow, apps always need these', 'Deny; a torch does not need contacts or the microphone, and consider deleting the app', 'Allow just once', 'Share it with friends first'], correctIndex: 1, explanation: 'Ask "does this feature need this?". Excessive permissions are a red flag.' },
    { id: 'm4q7', type: 'true_false', prompt: 'You can give a memorable false answer to a security question and store it in your password manager.', options: TF, correctIndex: 0, explanation: 'This stops attackers who research your real details from passing the check.' },
    { id: 'm4q8', type: 'mcq', prompt: 'Which privacy setting stops others attaching your name to posts without approval?', options: ['Dark mode', 'Tag review', 'Auto-play videos', 'Read receipts'], correctIndex: 1, explanation: 'Turning on tag review lets you approve tags before they appear on your profile.' },
    { id: 'm4q9', type: 'mcq', prompt: 'What can photo metadata contain?', options: ['Only the colours', 'Information such as where and when the photo was taken', 'Your password', 'Nothing useful'], correctIndex: 1, explanation: 'Metadata can include GPS location and time. Some services remove it, others do not.' },
    { id: 'm4q10', type: 'scenario', prompt: 'What is a good first step?', scenario: 'You want to see what a stranger could learn about you online.', options: ['Search your full name, usernames and email address', 'Delete all your accounts immediately', 'Post your details to compare', 'Nothing can be found anyway'], correctIndex: 0, explanation: 'Searching yourself shows what is publicly visible, so you know what to tighten.' },
  ],
}

/** Stable small hash, so a question always gets the same option order. */
function hash(text: string): number {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0
  return h
}

/**
 * Moves the correct option to a position picked from the question id, so the
 * right answer is spread evenly across A-D instead of clustering. True/false
 * questions keep their order.
 */
function balance(q: CyberQuizQuestion): CyberQuizQuestion {
  if (q.type === 'true_false' || q.options.length < 3) return q
  const target = hash(q.id) % q.options.length
  if (target === q.correctIndex) return q
  const options = [...q.options]
  ;[options[target], options[q.correctIndex]] = [options[q.correctIndex], options[target]]
  return { ...q, options, correctIndex: target }
}

export const QUIZZES: Record<string, CyberQuizQuestion[]> = Object.fromEntries(
  Object.entries({ ...LEVEL_1_QUIZZES, ...QUIZZES_L2_L3, ...QUIZZES_L4_L5 }).map(([slug, qs]) => [slug, qs.map(balance)]),
)
