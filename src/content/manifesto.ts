import type { Locale } from "@/i18n/config";

/**
 * Election manifesto (নির্বাচনী ইশতেহার) — Bangla text as published by the campaign
 * (sites.google.com/view/komol81, "ইশতেহার"); name spelling normalised to the official poster (ফয়সল).
 * English is a faithful translation.
 */
export type Priority = { icon: PriorityIcon; short: string; title: string; points: string[] };
export type PriorityIcon =
  | "roads" | "clean" | "education" | "health" | "youth" | "farmers"
  | "women" | "society" | "environment" | "poor" | "sports" | "accountability";

export type Manifesto = {
  title: string;
  tagline: string;
  greeting: string;
  salam: string;
  intro: string[];
  prioritiesTitle: string;
  priorities: Priority[];
  planTitle: string;
  plan: { title: string; text: string }[];
  pledgeTitle: string;
  pledge: string[];
  signoff: string;
  signature: string[];
};

const bn: Manifesto = {
  title: "নির্বাচনী ইশতেহার",
  tagline: "জনগণের সেবক, উন্নয়নের সহযাত্রী — গড়ব মানবিক ও সমৃদ্ধ রাজগঞ্জ।",
  greeting: "প্রিয় রাজগঞ্জ ইউনিয়নবাসী,",
  salam: "আসসালামু আলাইকুম।",
  intro: [
    "আমি ফয়সল ইনাম কমল। আপনাদেরই সন্তান, আপনাদেরই এলাকার মানুষ। এই জনপদের মাটি, মানুষ, ইতিহাস ও ঐতিহ্যের সঙ্গে আমার সম্পর্ক আত্মিক। আপনাদের সুখ-দুঃখ, আশা-আকাঙ্ক্ষা এবং দৈনন্দিন জীবনের নানা সমস্যার সঙ্গে আমি পরিচিত। মানুষের পাশে থাকা এবং সামর্থ্য অনুযায়ী মানুষের কল্যাণে কাজ করাকে আমি সবসময় নিজের দায়িত্ব বলে মনে করেছি।",
    "আমার কাছে জনপ্রতিনিধিত্ব মানে ক্ষমতা ভোগ নয়; বরং জনগণের সেবা করা, মানুষের অধিকার রক্ষা করা এবং এলাকার উন্নয়নে দায়িত্বশীল ভূমিকা পালন করা।",
    "আমি বিশ্বাস করি, একটি ইউনিয়নের প্রকৃত উন্নয়ন তখনই সম্ভব, যখন উন্নয়নের সুফল সমাজের প্রতিটি মানুষের কাছে পৌঁছায়—ধনী-গরিব, নারী-পুরুষ, তরুণ-বয়স্ক, সব শ্রেণি ও পেশার মানুষ সমান গুরুত্ব পান।",
    "সেই বিশ্বাস থেকেই ৬ নং রাজগঞ্জ ইউনিয়নকে আরও উন্নত, পরিচ্ছন্ন, নিরাপদ, মানবিক ও জনবান্ধব জনপদ হিসেবে গড়ে তোলার প্রত্যাশা নিয়ে আপনাদের সামনে আমার পরিকল্পনা তুলে ধরছি।",
  ],
  prioritiesTitle: "আমার অঙ্গীকার: ১২টি অগ্রাধিকার",
  priorities: [
    { icon: "roads", short: "রাস্তাঘাট", title: "রাস্তাঘাট ও যোগাযোগব্যবস্থার উন্নয়ন", points: [
      "ইউনিয়নের চলাচলের অনুপযোগী ও ক্ষতিগ্রস্ত রাস্তাগুলো চিহ্নিত করে অগ্রাধিকারভিত্তিতে সংস্কারের উদ্যোগ নেওয়া।",
      "প্রয়োজনীয় স্থানে সেতু, কালভার্ট ও ড্রেনেজব্যবস্থার উন্নয়নে সংশ্লিষ্ট কর্তৃপক্ষের সঙ্গে সমন্বয় করা।",
      "বর্ষা মৌসুমে জলাবদ্ধতা ও চলাচলের দুর্ভোগ কমাতে কার্যকর পরিকল্পনা গ্রহণ করা।",
      "গ্রাম, বাজার, শিক্ষাপ্রতিষ্ঠান ও গুরুত্বপূর্ণ জনসেবাকেন্দ্রগুলোর মধ্যে যোগাযোগব্যবস্থা উন্নয়নে কাজ করা।",
    ] },
    { icon: "clean", short: "স্বচ্ছ পরিষদ", title: "দুর্নীতিমুক্ত, স্বচ্ছ ও জবাবদিহিমূলক ইউনিয়ন পরিষদ", points: [
      "ইউনিয়ন পরিষদের সেবা, উন্নয়ন প্রকল্প ও বরাদ্দের তথ্য জনগণের কাছে সহজভাবে তুলে ধরার উদ্যোগ নেওয়া।",
      "সরকারি নিয়ম মেনে নাগরিক সনদ, জন্মনিবন্ধন-সংক্রান্ত সেবা এবং অন্যান্য প্রয়োজনীয় সেবা সহজলভ্য করার চেষ্টা করা।",
      "অনিয়ম, হয়রানি ও অবৈধ অর্থ দাবির বিরুদ্ধে নিয়মতান্ত্রিক ব্যবস্থা গ্রহণে উদ্যোগী হওয়া।",
      "জনগণের অভিযোগ ও পরামর্শ শোনার জন্য নিয়মিত গণশুনানি বা উন্মুক্ত মতবিনিময় সভার ব্যবস্থা করার উদ্যোগ নেওয়া।",
    ] },
    { icon: "education", short: "শিক্ষা", title: "শিক্ষা ও মেধাবী শিক্ষার্থীদের সহায়তা", points: [
      "শিক্ষাপ্রতিষ্ঠানের পরিবেশ, অবকাঠামো ও শিক্ষার মানোন্নয়নে সংশ্লিষ্ট কর্তৃপক্ষের সঙ্গে কাজ করা।",
      "দরিদ্র ও মেধাবী শিক্ষার্থীদের বৃত্তি, শিক্ষা উপকরণ ও অন্যান্য সহায়তার সুযোগ খুঁজে বের করা।",
      "ঝরে পড়া শিক্ষার্থীদের পুনরায় শিক্ষার আওতায় আনতে অভিভাবক ও শিক্ষকদের সঙ্গে সমন্বয় করা।",
      "শিক্ষার্থীদের খেলাধুলা, সাংস্কৃতিক চর্চা ও সৃজনশীল কর্মকাণ্ডে উৎসাহিত করা।",
    ] },
    { icon: "health", short: "স্বাস্থ্যসেবা", title: "স্বাস্থ্যসেবা ও মানবিক সহায়তা", points: [
      "ইউনিয়নের সাধারণ মানুষের প্রাথমিক স্বাস্থ্যসেবা পাওয়ার সুযোগ বাড়াতে সংশ্লিষ্ট স্বাস্থ্য বিভাগ ও প্রতিষ্ঠানের সঙ্গে সমন্বয় করা।",
      "দরিদ্র, অসহায় ও জরুরি চিকিৎসার প্রয়োজন রয়েছে—এমন মানুষের জন্য বিদ্যমান সরকারি সহায়তা ও সেবার তথ্য পৌঁছে দেওয়া।",
      "স্বেচ্ছায় রক্তদাতা সংগ্রহ, রক্তদাতাদের তালিকা এবং জরুরি রক্তের প্রয়োজনের সময় যোগাযোগব্যবস্থা গড়ে তোলার উদ্যোগ নেওয়া।",
      "মা ও শিশুর স্বাস্থ্য, পুষ্টি, পরিচ্ছন্নতা এবং রোগ প্রতিরোধ বিষয়ে সচেতনতামূলক কার্যক্রম উৎসাহিত করা।",
    ] },
    { icon: "youth", short: "তরুণ ও কর্মসংস্থান", title: "যুবসমাজের উন্নয়ন ও কর্মসংস্থান", points: [
      "তরুণদের দক্ষতা উন্নয়ন, কারিগরি প্রশিক্ষণ ও কর্মমুখী শিক্ষার সুযোগ সম্পর্কে তথ্য ও সহযোগিতা প্রদান করা।",
      "সরকারি-বেসরকারি প্রশিক্ষণ এবং কর্মসংস্থানমূলক প্রকল্পের সঙ্গে স্থানীয় তরুণদের সংযোগ স্থাপনে কাজ করা।",
      "খেলাধুলা, সাংস্কৃতিক কর্মকাণ্ড ও সামাজিক উদ্যোগে তরুণদের অংশগ্রহণ বাড়ানো।",
      "মাদক, কিশোর অপরাধ ও অসামাজিক কর্মকাণ্ড প্রতিরোধে পরিবার, শিক্ষাপ্রতিষ্ঠান, সমাজের দায়িত্বশীল ব্যক্তি ও সংশ্লিষ্ট কর্তৃপক্ষকে সঙ্গে নিয়ে সচেতনতা বৃদ্ধি করা।",
    ] },
    { icon: "farmers", short: "কৃষি ও উদ্যোক্তা", title: "কৃষক, মৎস্যচাষি ও ক্ষুদ্র উদ্যোক্তাদের পাশে থাকা", points: [
      "কৃষক ও মৎস্যচাষিদের সরকারি সহায়তা, প্রশিক্ষণ ও প্রণোদনা সম্পর্কে তথ্য পেতে সহযোগিতা করা।",
      "কৃষিপণ্য বাজারজাতকরণে স্থানীয় সমস্যাগুলো চিহ্নিত করে সংশ্লিষ্ট কর্তৃপক্ষের কাছে তুলে ধরা।",
      "ক্ষুদ্র ব্যবসায়ী ও উদ্যোক্তাদের বৈধ ব্যবসায়িক সেবা এবং প্রশিক্ষণের সুযোগ সম্পর্কে অবহিত করা।",
      "গ্রামীণ অর্থনীতি শক্তিশালী করতে স্থানীয় উৎপাদন, ব্যবসা ও কর্মসংস্থানমূলক উদ্যোগকে উৎসাহিত করা।",
    ] },
    { icon: "women", short: "নারী, শিশু ও প্রবীণ", title: "নারী, শিশু ও প্রবীণদের মর্যাদা ও নিরাপত্তা", points: [
      "নারী ও শিশু নির্যাতন, বাল্যবিবাহ এবং যৌতুকের বিরুদ্ধে সামাজিক সচেতনতা ও প্রতিরোধমূলক উদ্যোগ জোরদার করা।",
      "বিধবা, স্বামী পরিত্যক্তা, অসচ্ছল নারী ও সুবিধাবঞ্চিত পরিবারের জন্য প্রাপ্য সরকারি সহায়তা পেতে সহযোগিতা করা।",
      "প্রবীণ ও প্রতিবন্ধী ব্যক্তিদের নাগরিক সেবা গ্রহণ সহজ করতে প্রয়োজনীয় সহযোগিতার উদ্যোগ নেওয়া।",
      "নারীদের দক্ষতা উন্নয়ন, আত্মকর্মসংস্থান ও সামাজিক কর্মকাণ্ডে অংশগ্রহণের সুযোগ বাড়াতে কাজ করা।",
    ] },
    { icon: "society", short: "মানবিক সমাজ", title: "সুদ ও যৌতুকমুক্ত, মানবিক সমাজ গঠন", points: [
      "যৌতুক, বাল্যবিবাহ, পারিবারিক সহিংসতা ও সামাজিক বৈষম্যের বিরুদ্ধে জনসচেতনতামূলক কার্যক্রম পরিচালনায় উদ্যোগ নেওয়া।",
      "সুদমুক্ত ও নৈতিক আর্থিক লেনদেন সম্পর্কে সচেতনতা বৃদ্ধির পাশাপাশি দরিদ্র মানুষের জন্য বৈধ ও নিরাপদ সহায়তার সুযোগ সম্পর্কে তথ্য দেওয়া।",
      "সামাজিক বিরোধ ও পারিবারিক সমস্যার ক্ষেত্রে আইনসম্মত ও ন্যায়সংগত সমাধানে সহায়তা করা।",
      "ধর্মীয়, সামাজিক ও শিক্ষাপ্রতিষ্ঠানের দায়িত্বশীল ব্যক্তিদের সম্পৃক্ত করে পারস্পরিক শ্রদ্ধা, সহনশীলতা ও সম্প্রীতি জোরদার করা।",
    ] },
    { icon: "environment", short: "পরিবেশ ও পানি", title: "পরিচ্ছন্নতা, পরিবেশ ও নিরাপদ পানি", points: [
      "বর্জ্য ব্যবস্থাপনা ও নিয়মিত পরিচ্ছন্নতা কার্যক্রম উন্নয়নে স্থানীয় উদ্যোগ গ্রহণ করা।",
      "নিরাপদ পানির সমস্যা চিহ্নিত করে সংশ্লিষ্ট কর্তৃপক্ষের সহযোগিতায় সমাধানের চেষ্টা করা।",
      "খাল, নালা ও পানি নিষ্কাশনের পথ সচল রাখতে প্রয়োজনীয় উদ্যোগ নেওয়া।",
      "বৃক্ষরোপণ, পরিবেশ সংরক্ষণ ও জনস্বাস্থ্যবিষয়ক সচেতনতা বাড়ানো।",
    ] },
    { icon: "poor", short: "অসহায়ের অধিকার", title: "দরিদ্র ও অসহায় মানুষের অধিকার নিশ্চিত করা", points: [
      "বয়স্ক ভাতা, বিধবা ভাতা, প্রতিবন্ধী ভাতা এবং অন্যান্য সরকারি সামাজিক সুরক্ষা কর্মসূচিতে যোগ্য ব্যক্তিদের আবেদন ও তথ্যপ্রাপ্তিতে সহযোগিতা করা।",
      "সরকারি সহায়তা বিতরণে স্বচ্ছতা ও ন্যায্যতা নিশ্চিত করতে নিয়মতান্ত্রিকভাবে কাজ করা।",
      "প্রাকৃতিক দুর্যোগ, অগ্নিকাণ্ড বা আকস্মিক সংকটে ক্ষতিগ্রস্ত পরিবারগুলোর জন্য জরুরি সহায়তা সংগ্রহ ও সমন্বয়ের উদ্যোগ নেওয়া।",
      "রাজনৈতিক পরিচয়, ব্যক্তিগত সম্পর্ক কিংবা সামাজিক অবস্থানের ভিত্তিতে কাউকে বৈষম্যের শিকার হতে না দেওয়ার নীতিতে কাজ করা।",
    ] },
    { icon: "sports", short: "খেলাধুলা ও সংস্কৃতি", title: "ক্রীড়া, সংস্কৃতি ও সামাজিক সম্প্রীতি", points: [
      "তরুণদের সুস্থ বিনোদন ও শারীরিক বিকাশে খেলাধুলার আয়োজন এবং ক্রীড়াঙ্গনের উন্নয়নে উদ্যোগ নেওয়া।",
      "স্থানীয় সাংস্কৃতিক ঐতিহ্য, সামাজিক অনুষ্ঠান ও সৃজনশীল কর্মকাণ্ডকে উৎসাহিত করা।",
      "ধর্মীয় ও সামাজিক সম্প্রীতি বজায় রাখতে সব সম্প্রদায়ের মানুষের সঙ্গে সৌহার্দ্যপূর্ণ সম্পর্ক গড়ে তোলা।",
      "গ্রামভিত্তিক সামাজিক সংগঠন ও স্বেচ্ছাসেবীদের জনকল্যাণমূলক কাজে সম্পৃক্ত করার উদ্যোগ নেওয়া।",
    ] },
    { icon: "accountability", short: "জবাবদিহি", title: "জনগণের সঙ্গে সরাসরি যোগাযোগ ও নিয়মিত জবাবদিহি", points: [
      "ইউনিয়নের বিভিন্ন এলাকার মানুষের সমস্যা শোনা এবং অগ্রাধিকার নির্ধারণে তাঁদের মতামত গ্রহণ করা।",
      "উন্নয়ন প্রকল্পের অগ্রগতি ও সীমাবদ্ধতা সম্পর্কে জনগণকে অবহিত করার উদ্যোগ নেওয়া।",
      "ইউনিয়ন পরিষদের আইনগত দায়িত্ব ও আর্থিক সক্ষমতার মধ্যে থেকে বাস্তবসম্মত পরিকল্পনা গ্রহণ করা।",
      "জনগণের যৌক্তিক সমালোচনা, পরামর্শ ও অভিযোগকে গুরুত্ব দিয়ে দায়িত্ব পালনের চেষ্টা করা।",
    ] },
  ],
  planTitle: "আমার কাজের অগ্রাধিকার",
  plan: [
    { title: "মতামত ও প্রয়োজন নিরূপণ", text: "নির্বাচিত হলে প্রথম পর্যায়ে ইউনিয়নের প্রধান সমস্যাগুলো চিহ্নিত করার জন্য জনগণের মতামত গ্রহণ, এলাকাভিত্তিক প্রয়োজন নিরূপণ এবং বিদ্যমান উন্নয়ন প্রকল্প ও সেবার পর্যালোচনাকে গুরুত্ব দেব।" },
    { title: "অগ্রাধিকার ও সমন্বয়", text: "এরপর প্রয়োজন, জরুরিতা, বরাদ্দ এবং বাস্তবায়নযোগ্যতা বিবেচনায় উন্নয়নকাজের অগ্রাধিকার নির্ধারণের চেষ্টা করব। ইউনিয়ন পরিষদের নিজস্ব ক্ষমতার বাইরে থাকা বিষয়গুলোর জন্য উপজেলা ও জেলা প্রশাসনসহ সংশ্লিষ্ট সরকারি দপ্তরের সঙ্গে যোগাযোগ ও সমন্বয় করব।" },
    { title: "স্বচ্ছতা ও বিধি মেনে কাজ", text: "প্রতিটি কাজের ক্ষেত্রে আমার লক্ষ্য থাকবে—জনগণের প্রয়োজনকে গুরুত্ব দেওয়া, সরকারি বিধিবিধান অনুসরণ করা এবং কাজের অগ্রগতি সম্পর্কে যথাসম্ভব স্বচ্ছ থাকা।" },
  ],
  pledgeTitle: "জনগণের কাছে আমার অঙ্গীকার",
  pledge: [
    "আমি জানি, শুধু প্রতিশ্রুতি দিয়ে মানুষের আস্থা অর্জন করা যায় না। আস্থা অর্জন করতে হয় কাজের মাধ্যমে, দায়িত্ব পালনের মাধ্যমে এবং মানুষের দুঃসময়ে পাশে থাকার মাধ্যমে।",
    "আমি এমন একটি রাজগঞ্জ দেখতে চাই, যেখানে সাধারণ মানুষ সম্মানের সঙ্গে ইউনিয়ন পরিষদের সেবা পাবেন; শিক্ষার্থীরা এগিয়ে যাওয়ার সুযোগ পাবে; তরুণেরা দক্ষতা ও কর্মসংস্থানের পথ খুঁজে পাবে; অসহায় মানুষ প্রয়োজনের সময়ে সহযোগিতা পাবে; আর উন্নয়ন হবে জনগণের মতামত ও ন্যায্য অধিকারকে গুরুত্ব দিয়ে।",
    "আমি আপনাদের কাছে এমন কোনো প্রতিশ্রুতি দিতে চাই না, যা বাস্তবায়নের ক্ষমতা বা সম্পদ আমার হাতে নেই। বরং যে দায়িত্ব আমার ওপর অর্পিত হবে, তা সততা, নিষ্ঠা ও জবাবদিহির সঙ্গে পালনের অঙ্গীকার করতে চাই।",
    "আপনাদের মতামত হবে আমার পথনির্দেশনা, আপনাদের অধিকার হবে আমার দায়িত্ব, আর রাজগঞ্জ ইউনিয়নের কল্যাণ হবে আমার কাজের অন্যতম প্রধান লক্ষ্য।",
    "আসুন, পারস্পরিক শ্রদ্ধা, ঐক্য ও সহযোগিতার মাধ্যমে আমাদের প্রিয় রাজগঞ্জ ইউনিয়নকে আরও সুন্দর, উন্নত ও মানবিক জনপদ হিসেবে গড়ে তোলার প্রত্যাশায় একসঙ্গে এগিয়ে যাই।",
  ],
  signoff: "শুভেচ্ছান্তে,",
  signature: ["ফয়সল ইনাম কমল", "চেয়ারম্যান পদপ্রার্থী", "৬ নং রাজগঞ্জ ইউনিয়ন পরিষদ", "বেগমগঞ্জ, নোয়াখালী"],
};

const en: Manifesto = {
  title: "Election Manifesto",
  tagline: "Servant of the people, partner in progress — together we will build a humane and prosperous Rajganj.",
  greeting: "Dear residents of Rajganj Union,",
  salam: "Assalamu Alaikum.",
  intro: [
    "I am Foysal Inam Komol — your own son, a person of your own area. My bond with the soil, people, history and heritage of this place is deeply personal. I know your joys and sorrows, your hopes, and the many problems of daily life. I have always considered it my duty to stand beside people and work for their welfare as far as I am able.",
    "To me, being a public representative does not mean enjoying power; it means serving the people, protecting their rights and playing a responsible role in the development of the area.",
    "I believe a union can truly develop only when the benefits of development reach every person in society — rich and poor, women and men, young and old, people of every class and profession given equal importance.",
    "From that belief, I present my plan to you with the hope of building 6 No. Rajganj Union into a more developed, clean, safe, humane and people-friendly community.",
  ],
  prioritiesTitle: "My commitment: 12 priorities",
  priorities: [
    { icon: "roads", short: "Roads", title: "Roads and communication", points: [
      "Identify damaged and impassable roads in the union and take up repairs on a priority basis.",
      "Coordinate with the relevant authorities to build bridges, culverts and drainage where needed.",
      "Plan effectively to reduce waterlogging and travel hardship in the monsoon.",
      "Improve connections between villages, markets, schools and key public service centres.",
    ] },
    { icon: "clean", short: "Clean council", title: "A corruption-free, transparent and accountable Union Parishad", points: [
      "Make information on Union Parishad services, development projects and allocations easy for people to access.",
      "Within government rules, make citizenship certificates, birth-registration services and other essential services easier to get.",
      "Take lawful action against irregularities, harassment and illegal demands for money.",
      "Hold regular public hearings or open meetings to hear people's complaints and suggestions.",
    ] },
    { icon: "education", short: "Education", title: "Education and support for meritorious students", points: [
      "Work with the authorities to improve school environments, infrastructure and the quality of education.",
      "Find scholarships, learning materials and other support for poor and meritorious students.",
      "Work with parents and teachers to bring dropouts back into education.",
      "Encourage students in sports, culture and creative activities.",
    ] },
    { icon: "health", short: "Healthcare", title: "Healthcare and humanitarian support", points: [
      "Coordinate with health departments and institutions to widen access to primary healthcare.",
      "Bring information on existing government support and services to poor, helpless people and those needing urgent treatment.",
      "Build a list of voluntary blood donors and a contact system for emergencies.",
      "Encourage awareness on maternal and child health, nutrition, hygiene and disease prevention.",
    ] },
    { icon: "youth", short: "Youth & jobs", title: "Youth development and employment", points: [
      "Provide information and help on skills development, technical training and vocational education for young people.",
      "Connect local youth with government and private training and employment projects.",
      "Increase young people's participation in sports, culture and social initiatives.",
      "Raise awareness against drugs, juvenile crime and anti-social activities together with families, schools, community leaders and authorities.",
    ] },
    { icon: "farmers", short: "Farmers & business", title: "Standing by farmers, fish farmers and small entrepreneurs", points: [
      "Help farmers and fish farmers get information on government support, training and incentives.",
      "Identify local problems in marketing farm produce and raise them with the authorities.",
      "Inform small traders and entrepreneurs about lawful business services and training.",
      "Encourage local production, business and job-creating initiatives to strengthen the rural economy.",
    ] },
    { icon: "women", short: "Women, children, elderly", title: "Dignity and safety of women, children and the elderly", points: [
      "Strengthen awareness and prevention against violence towards women and children, child marriage and dowry.",
      "Help widows, abandoned women, poor women and deprived families get the government support they are entitled to.",
      "Make citizen services easier for elderly and disabled people.",
      "Expand opportunities for women's skills development, self-employment and participation in social activities.",
    ] },
    { icon: "society", short: "Humane society", title: "A humane society free of usury and dowry", points: [
      "Run awareness programmes against dowry, child marriage, family violence and social discrimination.",
      "Raise awareness of interest-free, ethical finance and inform poor people about lawful, safe support.",
      "Help resolve social disputes and family problems lawfully and fairly.",
      "Strengthen mutual respect, tolerance and harmony by involving religious, social and educational leaders.",
    ] },
    { icon: "environment", short: "Environment & water", title: "Cleanliness, environment and safe water", points: [
      "Take local initiatives to improve waste management and regular cleaning.",
      "Identify safe-water problems and solve them with the relevant authorities.",
      "Keep canals, drains and water outlets flowing.",
      "Promote tree planting, environmental protection and public-health awareness.",
    ] },
    { icon: "poor", short: "Rights of the poor", title: "Securing the rights of the poor and helpless", points: [
      "Help eligible people apply for and get information on old-age, widow, disability and other social safety allowances.",
      "Work systematically to ensure transparency and fairness in distributing government aid.",
      "Collect and coordinate emergency help for families hit by natural disasters, fires or sudden crises.",
      "Let no one be discriminated against because of political identity, personal relations or social standing.",
    ] },
    { icon: "sports", short: "Sports & culture", title: "Sports, culture and social harmony", points: [
      "Organise sports and improve playgrounds for young people's healthy recreation and growth.",
      "Encourage local cultural heritage, social events and creative activities.",
      "Build friendly relations with people of all communities to keep religious and social harmony.",
      "Involve village organisations and volunteers in public-welfare work.",
    ] },
    { icon: "accountability", short: "Accountability", title: "Direct contact and regular accountability", points: [
      "Listen to the problems of people across the union and take their views when setting priorities.",
      "Keep people informed of the progress and limits of development projects.",
      "Make realistic plans within the Union Parishad's legal duties and financial means.",
      "Take reasonable criticism, suggestions and complaints seriously in carrying out my duties.",
    ] },
  ],
  planTitle: "How I will work",
  plan: [
    { title: "Listen and assess needs", text: "If elected, my first step will be to gather people's views to identify the union's main problems, assess the needs of each area, and review existing development projects and services." },
    { title: "Set priorities and coordinate", text: "Then I will set development priorities by need, urgency, allocation and feasibility. For matters beyond the Union Parishad's own powers, I will coordinate with the upazila and district administration and the relevant government offices." },
    { title: "Transparent, by the rules", text: "In every task my aim will be to put people's needs first, follow government rules, and be as transparent as possible about progress." },
  ],
  pledgeTitle: "My pledge to the people",
  pledge: [
    "I know trust cannot be won by promises alone. It is earned through work, through fulfilling responsibilities and through standing by people in hard times.",
    "I want to see a Rajganj where ordinary people receive Union Parishad services with dignity; students get the chance to move ahead; young people find skills and jobs; helpless people get support when they need it; and development respects people's views and rightful claims.",
    "I do not want to make you any promise that I lack the power or resources to keep. Instead, I pledge to carry out whatever responsibility you give me with honesty, dedication and accountability.",
    "Your views will be my guide, your rights my responsibility, and the welfare of Rajganj Union one of the main goals of my work.",
    "Come, let us move forward together — with mutual respect, unity and cooperation — to make our beloved Rajganj Union a more beautiful, developed and humane community.",
  ],
  signoff: "With best wishes,",
  signature: ["Foysal Inam Komol", "Chairman Candidate", "6 No. Rajganj Union Parishad", "Begumganj, Noakhali"],
};

export const manifesto: Record<Locale, Manifesto> = { bn, en };
