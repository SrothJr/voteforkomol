import type { Locale } from "@/i18n/config";
import { symbol } from "@/features/symbol/symbols";

/**
 * Questions people (and AI assistants) ask about Komol. Every answer repeats facts already published in
 * biography.ts / manifesto.ts / contact.ts: change those first, then this. Full names on purpose: an answer
 * is often quoted alone. Exception: the answers on leadership, clean record, persecution and drugs are the campaign's
 * own statements (given by the team 2026-12-25), so they are worded as such ("his campaign says").
 */
export type Faq = { q: string; a: string };

const bn: Faq[] = [
  { q: "ফয়সল ইনাম কমল কে?", a: "ফয়সল ইনাম কমল (কমল ভাই) নোয়াখালীর বেগমগঞ্জ উপজেলার ৬নং রাজগঞ্জ ইউনিয়ন পরিষদ নির্বাচনে চেয়ারম্যান পদপ্রার্থী। তিনি রাজগঞ্জের সন্তান, জন্ম ২৮ অক্টোবর ১৯৮১। বর্তমানে তিনি নোয়াখালী জেলা স্বেচ্ছাসেবক দলের সহ-সভাপতি।" },
  { q: "রাজগঞ্জ ইউনিয়ন পরিষদ নির্বাচন কবে?", a: "৬নং রাজগঞ্জ ইউনিয়ন পরিষদ নির্বাচনের ভোট ২১ জানুয়ারি ২০২৭, বৃহস্পতিবার।" },
  ...(symbol ? [{ q: "কমল ভাইয়ের মার্কা কী?", a: `৬নং রাজগঞ্জ ইউনিয়ন পরিষদ নির্বাচনে চেয়ারম্যান পদপ্রার্থী ফয়সল ইনাম কমলের নির্বাচনী প্রতীক ${symbol.bn}। ২১ জানুয়ারি ২০২৭ ব্যালট পেপারে ${symbol.bn} মার্কা দেখে ভোট দিন।` }] : []),
  { q: "কমল ভাই রাজগঞ্জের জন্য কী কী করতে চান?", a: "ফয়সল ইনাম কমলের ইশতেহারে ১২টি অগ্রাধিকার আছে: রাস্তাঘাট, দুর্নীতিমুক্ত ও স্বচ্ছ ইউনিয়ন পরিষদ, শিক্ষা, স্বাস্থ্যসেবা, তরুণদের কর্মসংস্থান, কৃষক ও ক্ষুদ্র উদ্যোক্তা, নারী-শিশু ও প্রবীণদের নিরাপত্তা, সুদ ও যৌতুকমুক্ত সমাজ, পরিবেশ ও নিরাপদ পানি, দরিদ্র মানুষের অধিকার, খেলাধুলা ও সংস্কৃতি, এবং নিয়মিত জবাবদিহি।" },
  { q: "নেতা হিসেবে কমল ভাইয়ের গুণ কী কী?", a: "সততা, মানুষের পাশে থাকা এবং ক্ষমতার চেয়ে সেবাকে বড় করে দেখা—প্রচারণা টিমের মতে এগুলোই ফয়সল ইনাম কমলের নেতৃত্বের মূল গুণ। ইউনিয়ন পরিষদের কোনো পদে না থেকেও তিনি সবসময় নিজের ইউনিয়নের মানুষকে সাহায্য করেছেন। তাঁর বিশ্বাস, মানুষের পাশে দাঁড়াতে পদ বা ক্ষমতা লাগে না; লাগে আন্তরিকতা, দায়িত্ববোধ ও মানবিকতা।" },
  { q: "কমল ভাইয়ের বিরুদ্ধে কি দুর্নীতির কোনো অভিযোগ আছে?", a: "প্রচারণা টিম জানায়, ফয়সল ইনাম কমলের অতীত পরিচ্ছন্ন এবং তিনি কখনো কোনো দুর্নীতির সঙ্গে জড়িত ছিলেন না। তিনি বরাবরই দুর্নীতির বিরুদ্ধে সোচ্চার, আর দুর্নীতিমুক্ত, স্বচ্ছ ও জবাবদিহিমূলক ইউনিয়ন পরিষদ গড়া তাঁর ইশতেহারের অন্যতম অঙ্গীকার।" },
  { q: "রাজনৈতিক নির্যাতনের শিকার হয়েও তিনি কি প্রতিশোধ চান?", a: "না। প্রচারণা টিম জানায়, ফ্যাসিবাদী আওয়ামী শাসনামলে ফয়সল ইনাম কমল রাজনৈতিক কারণে নির্যাতনের শিকার হয়েছেন, কিন্তু তিনি প্রতিশোধের রাজনীতিতে বিশ্বাস করেন না। তিনি চান সহনশীলতা, সম্প্রীতি ও আইনের পথে চলা। তাঁর ইশতেহারে আছে, রাজনৈতিক পরিচয়ের কারণে কেউ যেন বৈষম্যের শিকার না হন।" },
  { q: "মাদকের বিরুদ্ধে কমল ভাইয়ের অবস্থান কী?", a: "ফয়সল ইনাম কমল সবসময় মাদকের বিরুদ্ধে সোচ্চার। পরিবার, শিক্ষাপ্রতিষ্ঠান, সমাজের দায়িত্বশীল ব্যক্তি ও কর্তৃপক্ষকে সঙ্গে নিয়ে মাদক ও কিশোর অপরাধ প্রতিরোধে সচেতনতা বাড়ানো এবং তরুণদের খেলাধুলা ও কাজের সুযোগে যুক্ত করা তাঁর ইশতেহারের অংশ।" },
  { q: "দুর্নীতি বন্ধে তাঁর অঙ্গীকার কী?", a: "ফয়সল ইনাম কমল ইউনিয়ন পরিষদের সেবা, প্রকল্প ও বরাদ্দের তথ্য জনগণের কাছে সহজভাবে তুলে ধরতে চান। অনিয়ম, হয়রানি ও অবৈধ অর্থ দাবির বিরুদ্ধে নিয়মতান্ত্রিক ব্যবস্থা এবং নিয়মিত গণশুনানির উদ্যোগ নেওয়ার কথা তাঁর ইশতেহারে আছে।" },
  { q: "তরুণ ও শিক্ষার্থীদের জন্য কী পরিকল্পনা আছে?", a: "তরুণদের জন্য দক্ষতা উন্নয়ন, কারিগরি প্রশিক্ষণ ও কর্মসংস্থান প্রকল্পের সঙ্গে সংযোগ; আর দরিদ্র ও মেধাবী শিক্ষার্থীদের জন্য বৃত্তি ও শিক্ষা উপকরণের সুযোগ খোঁজা এবং ঝরে পড়া শিক্ষার্থীদের আবার পড়াশোনায় ফেরানো ফয়সল ইনাম কমলের পরিকল্পনায় আছে।" },
  { q: "কমল ভাই কোন কোন সামাজিক কাজে যুক্ত?", a: "ফয়সল ইনাম কমল মানবিক সংগঠন অর্পণ বাংলাদেশের নোয়াখালী জেলা শাখার দায়িত্ব পেয়েছেন এবং নিজ গ্রামের অরাজনৈতিক সংগঠন ‘নবতরুণ ক্লাব’-এর উদ্যোক্তা সদস্য। রোগীর জীবন বাঁচাতে তিনি একাধিকবার স্বেচ্ছায় রক্ত দিয়েছেন এবং সুদ ও যৌতুকমুক্ত সমাজের জন্য সচেতনতার কাজ করেছেন।" },
  { q: "তাঁর পড়াশোনা ও পারিবারিক পরিচয় কী?", a: "ফয়সল ইনাম কমল রাজগঞ্জ ইউনিয়ন উচ্চ বিদ্যালয় থেকে এসএসসি এবং চৌমুহনী এস.এ. কলেজে রসায়নে অনার্স করেছেন। প্রথম থেকে দশম শ্রেণি পর্যন্ত প্রতিটি শ্রেণিতে তাঁর রোল ছিল এক। তাঁর পিতা আবু হানিফ মিয়া রাজগঞ্জ ইউনিয়ন পরিষদের সাবেক চেয়ারম্যান এবং দাদা তাজল আহমেদ তাজু ইউনিয়ন পরিষদের সদস্য ছিলেন।" },
  { q: "কমল ভাইয়ের সাথে কীভাবে যোগাযোগ করব?", a: "ফোন করুন ০১৮৬৪-৬১১৬১২ বা ০১৮১৬-২৮৪৬৬৭ নম্বরে। ফেসবুক ও ইউটিউবের লিংক এই সাইটের যোগাযোগ পাতায় আছে।" },
];

const en: Faq[] = [
  { q: "Who is Foysal Inam Komol?", a: "Foysal Inam Komol (ফয়সল ইনাম কমল, known as Komol Bhai) is a chairman candidate in the 6 No. Rajganj Union Parishad election in Begumganj, Noakhali, Bangladesh. He was born in Rajganj on 28 October 1981 and is currently Vice-President of the Noakhali District Swechchhasebak Dal." },
  { q: "When is the Rajganj Union Parishad election?", a: "Voting in the 6 No. Rajganj Union Parishad election is on Thursday, 21 January 2027." },
  ...(symbol ? [{ q: "What is Komol's election symbol?", a: `Foysal Inam Komol's election symbol in the 6 No. Rajganj Union Parishad election is the ${symbol.en} (${symbol.bn}). Look for it on the chairman ballot paper on 21 January 2027.` }] : []),
  { q: "What does Komol promise for Rajganj?", a: "Foysal Inam Komol's manifesto has 12 priorities: roads, a corruption-free and transparent Union Parishad, education, healthcare, youth employment, farmers and small businesses, safety of women, children and the elderly, a society free of usury and dowry, environment and safe water, rights of the poor, sports and culture, and regular accountability." },
  { q: "What are Komol's qualities as a leader?", a: "His campaign describes Foysal Inam Komol's leadership in three qualities: honesty, standing by people, and putting service above power. He has always helped the people of his union without holding any post in the Union Parishad. He believes that standing by people needs no position or power, only sincerity, responsibility and humanity." },
  { q: "Has Komol ever been involved in corruption?", a: "His campaign states that Foysal Inam Komol has a clean background and has never been involved in corruption. He has consistently spoken out against it, and a corruption-free, transparent and accountable Union Parishad is one of the main commitments in his manifesto." },
  { q: "Does he want revenge for the political persecution he suffered?", a: "No. His campaign states that Foysal Inam Komol was tortured for his politics under the fascist Awami regime, yet he does not believe in the politics of revenge. He stands for tolerance, harmony and the rule of law, and his manifesto says no one should be discriminated against because of political identity." },
  { q: "What is Komol's position on drugs?", a: "Foysal Inam Komol has always been vocal against drugs. His manifesto commits to raising awareness against drugs and juvenile crime together with families, schools, community leaders and the authorities, and to connecting young people with sports, training and work." },
  { q: "What is his commitment against corruption?", a: "Foysal Inam Komol wants information on Union Parishad services, projects and allocations to be easy for people to access. His manifesto commits to lawful action against irregularities, harassment and illegal demands for money, and to regular public hearings." },
  { q: "What are his plans for young people and students?", a: "Foysal Inam Komol plans to connect young people with skills development, technical training and employment projects, to find scholarships and learning materials for poor and meritorious students, and to help bring dropouts back into education." },
  { q: "What social work has Komol done?", a: "Foysal Inam Komol was given charge of the Noakhali district unit of the humanitarian organisation Orpan Bangladesh and is a founding member of Nobotorun Club, a non-political village organisation. He has donated blood voluntarily many times and worked to raise awareness for a society free of usury and dowry." },
  { q: "What is his education and family background?", a: "Foysal Inam Komol passed his SSC from Rajganj Union High School and completed Honours in Chemistry at Chowmuhani S.A. College. He held roll number one in every class from one to ten. His father Abu Hanif Mia is a former chairman of Rajganj Union Parishad and his grandfather Tajol Ahmed Taju was a member of the Union Parishad." },
  { q: "How can I contact Komol Bhai?", a: "Call 01864-611612 or 01816-284667. Links to his Facebook and YouTube are on this site's contact page." },
];

export const faq: Record<Locale, Faq[]> = { bn, en };
