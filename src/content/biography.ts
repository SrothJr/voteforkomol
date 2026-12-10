import type { Locale } from "@/i18n/config";

/**
 * Biography (পরিচিতি) — Bangla text as published by the campaign (sites.google.com/view/komol81, "পরিচিতি");
 * name spelling normalised to the official poster (ফয়সল). English is a faithful translation.
 */
export type BioIcon = "family" | "education" | "service" | "politics" | "humanitarian" | "leadership";
export type Biography = {
  title: string;
  lead: string;
  facts: { label: string; value: string }[];
  highlight: string;
  timeline: { year: string; text: string }[];
  timelineTitle: string;
  sections: { icon: BioIcon; title: string; paragraphs: string[] }[];
  closingTitle: string;
  closing: string[];
};

const bn: Biography = {
  title: "পরিচিতি",
  lead: "রাজগঞ্জের সন্তান — শিক্ষা, পারিবারিক ঐতিহ্য, মানবসেবা ও জনসম্পৃক্ততার পথে এক জীবন।",
  facts: [
    { label: "জন্ম", value: "২৮ অক্টোবর ১৯৮১" },
    { label: "জন্মস্থান", value: "৬ নং রাজগঞ্জ ইউনিয়ন" },
    { label: "শিক্ষা", value: "রসায়নে অনার্স" },
    { label: "রাজনীতিতে", value: "১৯৯৮ সাল থেকে" },
  ],
  highlight: "প্রথম শ্রেণি থেকে দশম শ্রেণি পর্যন্ত প্রতিটি শ্রেণিতেই তাঁর রোল নম্বর ছিল এক।",
  timelineTitle: "এক নজরে পথচলা",
  timeline: [
    { year: "১৯৮১", text: "রাজগঞ্জ ইউনিয়নে জন্ম" },
    { year: "শিক্ষা", text: "রাজগঞ্জ ইউনিয়ন উচ্চ বিদ্যালয় থেকে এসএসসি; চৌমুহনী এস.এ. কলেজে রসায়নে অনার্স" },
    { year: "১৯৯৮", text: "রাজনৈতিক কর্মকাণ্ডে সম্পৃক্ততা শুরু" },
    { year: "মানবসেবা", text: "অর্পণ বাংলাদেশের নোয়াখালী জেলা শাখার দায়িত্ব" },
    { year: "বর্তমান", text: "সহ-সভাপতি, নোয়াখালী জেলা স্বেচ্ছাসেবক দল" },
  ],
  sections: [
    { icon: "family", title: "জন্ম ও পারিবারিক পরিচয়", paragraphs: [
      "ফয়সল ইনাম কমল ১৯৮১ সালের ২৮ অক্টোবর নোয়াখালী জেলার বেগমগঞ্জ থানার অন্তর্গত ৬ নং রাজগঞ্জ ইউনিয়নের এক সম্ভ্রান্ত মুসলিম পরিবারে জন্মগ্রহণ করেন। পারিবারিক ঐতিহ্য, সামাজিক মূল্যবোধ ও জনসেবার চেতনা তাঁর বেড়ে ওঠার ক্ষেত্রে গুরুত্বপূর্ণ ভূমিকা পালন করেছে।",
      "তাঁর দাদা তাজল আহমেদ তাজু ছিলেন ইউনিয়ন পরিষদের একজন সদস্য এবং তাঁর পিতা জনাব আবু হানিফ মিয়া ছিলেন রাজগঞ্জ ইউনিয়ন পরিষদের সাবেক চেয়ারম্যান। তাঁর মাতা ফেরদৌসি বেগম। পারিবারিক পরিমণ্ডল থেকেই তিনি সমাজের মানুষের সঙ্গে সম্পৃক্ত থাকা এবং মানুষের কল্যাণে কাজ করার অনুপ্রেরণা লাভ করেন।",
      "চার ভাইবোনের মধ্যে ফয়সল ইনাম কমল সবার বড়। তাঁর এক ছোট ভাই খুলনা প্রকৌশল ও প্রযুক্তি বিশ্ববিদ্যালয়ের (কুয়েট) মেকানিক্যাল ইঞ্জিনিয়ারিং বিভাগের প্রধান হিসেবে দায়িত্ব পালন করছেন। অপর ছোট ভাই একই বিশ্ববিদ্যালয় থেকে সিভিল ইঞ্জিনিয়ারিংয়ে পড়াশোনা শেষ করে বর্তমানে পরিবারসহ অস্ট্রেলিয়ায় বসবাস করছেন। তাঁর ছোট বোন নোয়াখালী কলেজ থেকে বিএ ডিগ্রি অর্জন করেছেন। ব্যক্তিগত জীবনে তিনি শাখেরা জাহান সাথীকে বিয়ে করেন। তাঁদের সংসারে দুই ছেলে ও এক মেয়ে—কাব্য, কালিম ও খাদিজা।",
    ] },
    { icon: "education", title: "শিক্ষাজীবন: মেধা ও অধ্যবসায়ের পরিচয়", paragraphs: [
      "ফয়সল ইনাম কমলের শিক্ষাজীবনের সূচনা নিজ গ্রামের রাজুল্যাপুর সরকারি প্রাথমিক বিদ্যালয়ে। পরবর্তী সময়ে তিনি রাজগঞ্জ ইউনিয়ন উচ্চ বিদ্যালয় থেকে এসএসসি সম্পন্ন করেন। তাঁর শিক্ষাজীবনের অন্যতম উল্লেখযোগ্য দিক হলো, প্রথম শ্রেণি থেকে দশম শ্রেণি পর্যন্ত প্রতিটি শ্রেণিতেই তাঁর রোল নম্বর ছিল এক।",
      "এরপর তিনি চৌমুহনী এস.এ. কলেজে কলেজজীবন শুরু করেন। উচ্চশিক্ষার ধারাবাহিকতায় তিনি রসায়ন বিষয়ে অনার্স করেন। শিক্ষাজীবনে মেধা, অধ্যবসায় ও ধারাবাহিক সাফল্যের পাশাপাশি সামাজিক ও রাজনৈতিক কর্মকাণ্ডের প্রতিও তাঁর আগ্রহ ছিল প্রবল।",
    ] },
    { icon: "service", title: "সামাজিক কর্মকাণ্ড ও মানবসেবায় অবদান", paragraphs: [
      "ফয়সল ইনাম কমলের জীবনের অন্যতম গুরুত্বপূর্ণ দিক হলো সামাজিক কর্মকাণ্ডে সক্রিয় অংশগ্রহণ এবং মানুষের বিপদে পাশে দাঁড়ানোর মানসিকতা। পড়াশোনার পাশাপাশি তিনি নিজ গ্রামের সামাজিক উন্নয়ন ও জনকল্যাণমূলক কর্মকাণ্ডে সম্পৃক্ত হন।",
      "তিনি নিজ গ্রামে ‘নবতরুণ ক্লাব’ নামের একটি অরাজনৈতিক সংগঠনের উদ্যোক্তা সদস্য হিসেবে ভূমিকা পালন করেন। এই সংগঠনের মাধ্যমে গ্রামের ছোট ছোট উন্নয়নমূলক উদ্যোগ ও সামাজিক কার্যক্রমে অংশগ্রহণ করেন। একই সঙ্গে সুদ ও যৌতুকমুক্ত সমাজ গঠনে সামাজিক সচেতনতা সৃষ্টির উদ্যোগ নেন।",
      "মানবসেবাকে তিনি কেবল কথার মধ্যে সীমাবদ্ধ রাখেননি। মুমূর্ষু রোগীর জীবন বাঁচাতে তিনি একাধিকবার স্বেচ্ছায় রক্তদান করেছেন। বিপদগ্রস্ত মানুষের প্রয়োজনে সহযোগিতার হাত বাড়িয়ে দেওয়া এবং দুঃসময়ে মানুষের পাশে দাঁড়ানো তাঁর সামাজিক কর্মকাণ্ডের উল্লেখযোগ্য বৈশিষ্ট্য। তাঁর দৃষ্টিতে, মানুষের পাশে দাঁড়ানোর জন্য কোনো বিশেষ পদ বা ক্ষমতার প্রয়োজন নেই; প্রয়োজন আন্তরিকতা, দায়িত্ববোধ ও মানবিক মানসিকতা।",
    ] },
    { icon: "politics", title: "রাজনৈতিক আদর্শ ও পথচলা", paragraphs: [
      "ফয়সল ইনাম কমল শহীদ রাষ্ট্রপতি জিয়াউর রহমানের রাজনৈতিক আদর্শে বিশ্বাসী। তাঁর দেওয়া তথ্য অনুযায়ী, ১৯৯৮ সাল থেকে তিনি রাজনৈতিক কর্মকাণ্ডের সঙ্গে সম্পৃক্ত হন। দীর্ঘ রাজনৈতিক পথচলায় পদ-পদবি কিংবা ব্যক্তিগত ক্ষমতা অর্জনের চেয়ে জনকল্যাণ ও মানুষের অধিকার প্রতিষ্ঠার বিষয়টিকে তিনি বেশি গুরুত্ব দিয়ে এসেছেন।",
      "তাঁর রাজনৈতিক দর্শনের মূল কথা—রাজনীতি হবে দেশের জন্য, দেশের মানুষের জন্য; ব্যক্তিগত পদ বা ক্ষমতা ভোগের জন্য নয়। এই বিশ্বাস থেকেই তিনি সামাজিক ও রাজনৈতিক কর্মকাণ্ডে সক্রিয় থাকার চেষ্টা করেছেন।",
      "তাঁর কাছে রাজনীতি কেবল সাংগঠনিক পরিচয়ের বিষয় নয়; বরং মানুষের দুঃখ-দুর্দশা উপলব্ধি করা, বিপদে পাশে দাঁড়ানো এবং সমাজ ও রাষ্ট্রের কল্যাণে ভূমিকা রাখার একটি দায়িত্বশীল ক্ষেত্র।",
    ] },
    { icon: "humanitarian", title: "অর্পণ বাংলাদেশের সঙ্গে মানবিক কার্যক্রম", paragraphs: [
      "আর্তমানবতার সেবায় নিয়োজিত সংগঠন অর্পণ বাংলাদেশের প্রতিষ্ঠাতা বিথিকা বিনতে হোসাইনের নজরে আসেন ফয়সল ইনাম কমল। মানুষের কল্যাণে তাঁর কাজ, আত্মত্যাগের মানসিকতা এবং প্রতিকূল পরিস্থিতিতেও দায়িত্ব পালনের আগ্রহের পরিপ্রেক্ষিতে তাঁকে অর্পণ বাংলাদেশের নোয়াখালী জেলা শাখার দায়িত্ব দেওয়া হয়।",
      "এই দায়িত্ব পাওয়ার পর নোয়াখালীতে রাজনৈতিক আন্দোলন-সংগ্রামের সময় গুম, খুন ও নির্যাতনের শিকার নেতাকর্মী এবং তাঁদের পরিবারের পাশে দাঁড়ানোর উদ্যোগে তিনি ভূমিকা রাখেন। অর্পণ বাংলাদেশের মাধ্যমে ক্ষতিগ্রস্ত পরিবারগুলোর জন্য আর্থিক সহায়তা নিশ্চিত করার কাজেও তিনি সম্পৃক্ত ছিলেন।",
      "সংকটাপন্ন মানুষের পাশে দাঁড়ানো এবং অসহায় পরিবারের কষ্ট লাঘবে সহযোগিতা করার এই প্রচেষ্টা তাঁর মানবিক কর্মকাণ্ডের একটি গুরুত্বপূর্ণ অধ্যায়। সংগঠনের দায়িত্ব পালনের মধ্য দিয়ে তিনি জনসেবার ক্ষেত্রকে আরও বিস্তৃত করার সুযোগ পান।",
    ] },
    { icon: "leadership", title: "সাংগঠনিক দায়িত্ব ও নেতৃত্ব", paragraphs: [
      "বর্তমানে ফয়সল ইনাম কমল নোয়াখালী জেলা স্বেচ্ছাসেবক দলের সহ-সভাপতি হিসেবে দায়িত্ব পালন করছেন। সামাজিক ও রাজনৈতিক কর্মকাণ্ডে দীর্ঘদিনের সম্পৃক্ততা, সাংগঠনিক কার্যক্রমে অংশগ্রহণ এবং মানুষের সঙ্গে নিবিড় যোগাযোগ তাঁর রাজনৈতিক পরিচয়ের গুরুত্বপূর্ণ অংশ।",
      "তিনি বিশ্বাস করেন, একজন নেতার প্রকৃত মূল্যায়ন হওয়া উচিত তাঁর সততা, যোগ্যতা, দায়িত্বশীলতা এবং মানুষের প্রয়োজনে পাশে থাকার মানসিকতার ভিত্তিতে। ব্যক্তিগত স্বার্থের ঊর্ধ্বে উঠে জনকল্যাণে কাজ করাই হওয়া উচিত নেতৃত্বের মূল লক্ষ্য।",
    ] },
  ],
  closingTitle: "পরিশেষে",
  closing: [
    "ফয়সল ইনাম কমলের জীবনপথে শিক্ষা, পারিবারিক ঐতিহ্য, সামাজিক সম্পৃক্ততা, মানবসেবা এবং রাজনৈতিক কর্মকাণ্ড—প্রতিটি ক্ষেত্রই গুরুত্বপূর্ণ স্থান দখল করে আছে। নিজ এলাকার মানুষের সঙ্গে সম্পর্ক বজায় রাখা এবং সংকটের সময়ে তাঁদের পাশে দাঁড়ানোর আকাঙ্ক্ষা তাঁর ব্যক্তিগত ও সাংগঠনিক পরিচয়ের উল্লেখযোগ্য দিক।",
    "রাজগঞ্জ ইউনিয়নের ভবিষ্যৎ উন্নয়ন, জনসেবার প্রসার এবং সাধারণ মানুষের প্রত্যাশা পূরণের ক্ষেত্রে একজন জনপ্রতিনিধির সততা, দক্ষতা, আন্তরিকতা ও জবাবদিহি অত্যন্ত গুরুত্বপূর্ণ। ফয়সল ইনাম কমলের জনসম্পৃক্ততার অভিজ্ঞতা ও সামাজিক কর্মকাণ্ডকে সামনে রেখে তাঁর আগামী দিনের পথচলা মূল্যায়ন করবেন রাজগঞ্জ ইউনিয়নের জনগণ। মানুষের আস্থা, জনকল্যাণের অঙ্গীকার এবং এলাকার উন্নয়নের প্রত্যাশা—এই তিনটি বিষয়কে সামনে রেখেই এগিয়ে চলুক ফয়সল ইনাম কমলের আগামী দিনের পথচলা।",
  ],
};

const en: Biography = {
  title: "About",
  lead: "A son of Rajganj — a life shaped by education, family tradition, service to people and public engagement.",
  facts: [
    { label: "Born", value: "28 October 1981" },
    { label: "Birthplace", value: "6 No. Rajganj Union" },
    { label: "Education", value: "Honours in Chemistry" },
    { label: "In politics", value: "Since 1998" },
  ],
  highlight: "From class one to class ten, he was first in his class (roll number one) every single year.",
  timelineTitle: "At a glance",
  timeline: [
    { year: "1981", text: "Born in Rajganj Union" },
    { year: "Education", text: "SSC from Rajganj Union High School; Honours in Chemistry at Chowmuhani S.A. College" },
    { year: "1998", text: "Began political work" },
    { year: "Service", text: "Head of the Noakhali district unit of Orpan Bangladesh" },
    { year: "Now", text: "Vice-President, Noakhali District Swechchhasebak Dal" },
  ],
  sections: [
    { icon: "family", title: "Birth and family", paragraphs: [
      "Foysal Inam Komol was born on 28 October 1981 into a respected Muslim family of 6 No. Rajganj Union, Begumganj, Noakhali. Family tradition, social values and a spirit of public service shaped his upbringing.",
      "His grandfather Tajol Ahmed Taju was a member of the Union Parishad, and his father Abu Hanif Mia was a former chairman of Rajganj Union Parishad. His mother is Ferdousi Begum. From his family he drew the inspiration to stay close to people and work for their welfare.",
      "He is the eldest of four siblings. One younger brother heads the Department of Mechanical Engineering at Khulna University of Engineering & Technology (KUET); another studied civil engineering at the same university and now lives in Australia with his family. His younger sister earned a BA from Noakhali College. He is married to Shakhera Jahan Sathi; they have two sons and a daughter — Kabbo, Kalim and Khadija.",
    ] },
    { icon: "education", title: "Education: merit and perseverance", paragraphs: [
      "His schooling began at Rajullapur Government Primary School in his own village, and he passed his SSC from Rajganj Union High School. Remarkably, from class one to class ten he held roll number one in every class.",
      "He then studied at Chowmuhani S.A. College and went on to complete Honours in Chemistry. Alongside his studies, he had a strong interest in social and political work.",
    ] },
    { icon: "service", title: "Social work and service to people", paragraphs: [
      "Active social work and readiness to stand by people in trouble are central to his life. Alongside his studies he took part in social development and welfare work in his village.",
      "He was a founding member of 'Nobotorun Club', a non-political village organisation, through which he joined small development initiatives and social activities, and worked to raise awareness for a society free of usury and dowry.",
      "He has not kept service to words alone: he has donated blood voluntarily many times to save critically ill patients. Lending a hand to people in danger and standing by them in hard times mark his social work. In his view, standing by people needs no special post or power — only sincerity, responsibility and humanity.",
    ] },
    { icon: "politics", title: "Political ideals and journey", paragraphs: [
      "He believes in the political ideals of Shaheed President Ziaur Rahman. By his own account he has been involved in politics since 1998, giving more importance to public welfare and people's rights than to posts or personal power.",
      "The core of his political philosophy: politics is for the country and its people, not for enjoying personal position or power. From this belief he has tried to stay active in social and political work.",
      "To him politics is not just an organisational identity, but a responsible field for understanding people's suffering, standing by them in danger, and contributing to the welfare of society and the state.",
    ] },
    { icon: "humanitarian", title: "Humanitarian work with Orpan Bangladesh", paragraphs: [
      "His work for people, spirit of sacrifice and willingness to serve in difficult circumstances came to the attention of Bithika Binte Hossain, founder of the humanitarian organisation Orpan Bangladesh, and he was given charge of its Noakhali district unit.",
      "In that role he helped stand by activists in Noakhali who were victims of enforced disappearance, killing and torture during political movements, and their families, and was involved in arranging financial support for affected families through Orpan Bangladesh.",
      "Standing by people in crisis and easing the hardship of helpless families is an important chapter of his humanitarian work, and the role widened his field of public service.",
    ] },
    { icon: "leadership", title: "Organisational role and leadership", paragraphs: [
      "He currently serves as Vice-President of the Noakhali District Swechchhasebak Dal. Long involvement in social and political work, organisational activity and close contact with people are key parts of his political identity.",
      "He believes a leader should be judged by honesty, ability, responsibility and readiness to stand by people in need — and that working for public welfare above personal interest should be the main aim of leadership.",
    ] },
  ],
  closingTitle: "In closing",
  closing: [
    "Education, family tradition, social engagement, service to people and political work all hold an important place in his life. Staying connected with the people of his area and standing by them in times of crisis are defining parts of who he is.",
    "Honesty, skill, sincerity and accountability matter greatly for the future development of Rajganj Union and for meeting people's expectations. The people of Rajganj Union will judge his path ahead in light of his public engagement and social work. May his journey continue, guided by people's trust, a commitment to public welfare and the hope for local development.",
  ],
};

export const biography: Record<Locale, Biography> = { bn, en };
