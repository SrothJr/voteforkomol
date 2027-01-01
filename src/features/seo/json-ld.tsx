import { social } from "@/content/contact";
import type { Faq } from "@/content/faq";
import { site } from "@/lib/site";
import { fillSymbol } from "@/features/symbol/symbols";

// Machine-readable facts for search engines and AI assistants (schema.org). Invisible on the page.
// Only facts the campaign already publishes in src/content; no family members other than on the biography page itself.

const personId = `${site.url}/#komol`;

const person = {
  "@type": "Person",
  "@id": personId,
  name: "Foysal Inam Komol",
  alternateName: ["ফয়সল ইনাম কমল", "কমল ভাই", "Komol Bhai", "Faysal Inam Komol", "Foysal Enam Kamal", "ফয়সাল ইনাম কমল"],
  description: fillSymbol("Chairman candidate, 6 No. Rajganj Union Parishad election (21 January 2027), Begumganj, Noakhali, Bangladesh. ৬নং রাজগঞ্জ ইউনিয়ন পরিষদ নির্বাচনে চেয়ারম্যান পদপ্রার্থী।{symbolFact}{symbolFactEn}"),
  jobTitle: "Chairman candidate, 6 No. Rajganj Union Parishad",
  birthDate: "1981-10-28",
  birthPlace: { "@type": "Place", name: "Rajganj Union, Begumganj, Noakhali, Bangladesh" },
  nationality: { "@type": "Country", name: "Bangladesh" },
  alumniOf: [
    { "@type": "HighSchool", name: "Rajganj Union High School" },
    { "@type": "CollegeOrUniversity", name: "Chowmuhani S.A. College" },
  ],
  memberOf: { "@type": "Organization", name: "Noakhali District Swechchhasebak Dal" },
  url: site.url,
  image: `${site.url}/img/app-512.png`,
  sameAs: [social.facebookProfile, social.facebookPage, social.youtube],
};

const website = {
  "@type": "WebSite",
  "@id": `${site.url}/#website`,
  name: "Vote for Komol",
  alternateName: ["কমল ভাইকে ভোট দিন", "voteforkomol"],
  url: site.url,
  inLanguage: ["bn", "en"],
  about: { "@id": personId },
};

const election = {
  "@type": "Event",
  name: "৬নং রাজগঞ্জ ইউনিয়ন পরিষদ নির্বাচন ২০২৭ (Rajganj Union Parishad election)",
  startDate: site.electionDate.slice(0, 10),
  location: { "@type": "Place", name: "6 No. Rajganj Union", address: "Rajganj, Begumganj, Noakhali, Bangladesh" },
  about: { "@id": personId },
};

function Script({ graph }: { graph: object[] }) {
  // "<" escaped so text can never close the script tag
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

/** Who Komol is, this website, the election. On the home and biography pages. */
export const CandidateJsonLd = () => <Script graph={[person, website, election]} />;

export const FaqJsonLd = ({ items, lang }: { items: Faq[]; lang: string }) => (
  <Script graph={[person, {
    "@type": "FAQPage", inLanguage: lang, about: { "@id": personId },
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }]} />
);
