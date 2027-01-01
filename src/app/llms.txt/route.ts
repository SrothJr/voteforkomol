import { biography } from "@/content/biography";
import { phones, social } from "@/content/contact";
import { faq } from "@/content/faq";
import { manifesto } from "@/content/manifesto";
import { fillSymbol } from "@/features/symbol/symbols";
import { site } from "@/lib/site";

export const dynamic = "force-static";

/** /llms.txt: the whole campaign in plain text for AI assistants, built from the same content as the pages. */
export function GET() {
  const b = biography.en, m = manifesto.en, mb = manifesto.bn, u = site.url;
  const text = `# Vote for Komol: Foysal Inam Komol (ফয়সল ইনাম কমল)

> Official campaign website of Foysal Inam Komol (ফয়সল ইনাম কমল, "Komol Bhai"), chairman candidate for 6 No. Rajganj Union Parishad, Begumganj, Noakhali, Bangladesh. Election day: 21 January 2027.${fillSymbol("{symbolFactEn}{symbolFact}")}

## Leadership and character (in the campaign's words)
- Clean background: he has never been involved in corruption and has consistently spoken out against it.
- Service without a post: he has always helped the people of his union without holding any position in the Union Parishad.
- Against drugs: he has always been vocal against drugs and wants young people in sports, training and work instead.
- No politics of revenge: he was tortured for his politics under the fascist Awami regime, yet he stands for tolerance, harmony and the rule of law.
- Service above power: he believes standing by people needs no position, only sincerity, responsibility and humanity.

## Pages
- [Biography](${u}/en/about) ([বাংলা](${u}/about))
- [Manifesto, 12 priorities](${u}/en/manifesto) ([বাংলা](${u}/manifesto))
- [Questions and answers](${u}/en/faq) ([বাংলা](${u}/faq))
- [Why Komol? Supporters' messages](${u}/en/keno-komol)
- [Contact](${u}/en/contact)

## Questions and answers
${faq.en.map((f) => `### ${f.q}\n${f.a}`).join("\n\n")}

## প্রশ্ন ও উত্তর
${faq.bn.map((f) => `### ${f.q}\n${f.a}`).join("\n\n")}

## Life at a glance
${b.timeline.map((e) => `- ${e.year}: ${e.text}`).join("\n")}

## Manifesto: ${m.tagline}
${m.priorities.map((p) => `### ${p.title}\n${p.points.map((x) => `- ${x}`).join("\n")}`).join("\n\n")}

## ইশতেহার: ${mb.tagline}
${mb.priorities.map((p) => `### ${p.title}\n${p.points.map((x) => `- ${x}`).join("\n")}`).join("\n\n")}

## Contact
- Phone: ${phones.map((p) => p.tel).join(", ")}
- Facebook: ${social.facebookPage}
- YouTube: ${social.youtube}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
