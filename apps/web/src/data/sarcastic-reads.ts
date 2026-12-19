export interface SarcasticRead {
  id: string;
  kind: 'Competitor Roast' | 'Mini-Story' | 'Pep Talk';
  title?: string;
  body: string;
}

export const SARCASTIC_READS: SarcasticRead[] = [
  {
    id: 'r1',
    kind: 'Competitor Roast',
    body: 'Other "free" PDF sites let you edit for 10 minutes, then pop a ₹499/mo auto-renew paywall the second you click Download. Here, your own CPU does the work for ₹0.',
  },
  {
    id: 'r2',
    kind: 'Competitor Roast',
    body: '"Your files are deleted from our servers after 2 hours (trust us bro)." Or—hear us out—what if your Aadhaar never went to a stranger’s server in the first place?',
  },
  {
    id: 'r3',
    kind: 'Competitor Roast',
    body: '"You have reached your daily limit of 2 files! Wait 59 minutes or go Pro!" Why would anyone put a cooldown timer on your own laptop?',
  },
  {
    id: 'r4',
    kind: 'Competitor Roast',
    body: 'No forced "Sign up with Google + verify email + tell us your job title" quiz just to merge two PDFs. Drop file, get file, live your life!',
  },
  {
    id: 'r5',
    kind: 'Competitor Roast',
    body: 'No giant diagonal "CREATED WITH FREE TRIAL" watermark stamped across your face. You’re applying for a job, not sponsoring a PDF company.',
  },
  {
    id: 'r6',
    kind: 'Competitor Roast',
    body: 'Ever notice how some sites put you in "Position #14 in queue — upgrade to skip"? That’s just a fake timer. Your browser is crunching this at full local speed right now.',
  },
  {
    id: 'r7',
    kind: 'Competitor Roast',
    body: 'No 3 fake green "DOWNLOAD NOW" ad buttons playing hide-and-seek with the real file. Just one honest button and zero sketchy pop-ups.',
  },
  {
    id: 'r8',
    kind: 'Competitor Roast',
    body: '"File is 5.2 MB — Free plan limit is 5 MB!" Congratulations, every smartphone camera since 2016 is outlawed. Meanwhile, we don’t have a server to whine about your file size.',
  },
  {
    id: 's1',
    kind: 'Mini-Story',
    title: 'The 11:58 PM Legend',
    body: 'Rohan started filling his exam form at 11:40 PM because "it only takes five minutes." By 11:56 PM, his signature was 21.3 KB and the portal demanded 20 KB. Good thing you found us before opening MS Paint.',
  },
  {
    id: 'p1',
    kind: 'Pep Talk',
    body: 'Zero bytes uploaded, zero sign-ups, zero creepy tracking pixels. Just you, your browser, and a freshly fixed file ready to breeze through that portal!',
  },
  {
    id: 's2',
    kind: 'Mini-Story',
    title: 'The Cyber Café Printer Pact',
    body: 'Every neighbourhood cyber café owns one printer from 2011 that smells fear. It prints wedding invites at 40 pages a minute, yet jams in three dimensions when an admit card arrives. At least your file is spotless!',
  },
  {
    id: 's3',
    kind: 'Mini-Story',
    title: 'The Triple-Signature Ritual',
    body: 'UPSC asks you to sign three times vertically on one sheet. The first signature is confident, the second looks like your cousin wrote it, and the third is a mild earthquake—and we still resize all three like a pro.',
  },
  {
    id: 'r9',
    kind: 'Competitor Roast',
    body: 'Compressing your PDF right in your browser without a single cloud server. Somewhere, a venture-backed SaaS pricing page just shed a single, tiny tear.',
  },
  {
    id: 's4',
    kind: 'Mini-Story',
    title: 'Dark Mode vs. 2 AM Eyes',
    body: 'At 2:14 AM, opening a pure-white 600-page scanned notes PDF hits like a flashbang. Inverting the colours won’t finish the syllabus for you, but your retinas are throwing you a thank-you party right now.',
  },
  {
    id: 's5',
    kind: 'Mini-Story',
    title: 'The Black-Slate Photoshoot',
    body: 'Defence forms want you holding a black slate with your name and date in white chalk. Half the country spent 45 minutes hunting for chalk before realizing we can stamp it cleanly in two seconds.',
  },
  {
    id: 'p2',
    kind: 'Pep Talk',
    body: 'You just dodged a ₹499/mo trap, three fake download ads, a forced account wall, and a mild meltdown. Treat yourself to a chai after this finishes!',
  },
  {
    id: 's6',
    kind: 'Mini-Story',
    title: 'One Photo, Seven Portals',
    body: 'Priya applied for NEET, CUET, JEE, and two state exams in one week. Before JustFixMyFile, her gallery had 47 copies named final_v2_ACTUALLY_20kb_please.jpg. Now it’s one clean ZIP.',
  },
  {
    id: 'p3',
    kind: 'Pep Talk',
    body: 'Fun dare: turn off your Wi-Fi right after this and fix another file. Watching an offline browser beat paid cloud apps is pure serotonin.',
  },
];

export function pickRandomRead(excludeId?: string): SarcasticRead {
  const pool = excludeId ? SARCASTIC_READS.filter((r) => r.id !== excludeId) : SARCASTIC_READS;
  return pool[Math.floor(Math.random() * pool.length)] || SARCASTIC_READS[0];
}
