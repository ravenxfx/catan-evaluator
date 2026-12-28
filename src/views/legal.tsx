import type { Metadata } from "next";
import { Lang, LEGAL_PATHS } from "@/lib/i18n";
import { OWNER } from "@/lib/owner";
import { pageMetadata } from "@/lib/site";

const TEXT = {
  en: {
    notice: "Legal notice",
    noticeDescription: "Who runs catan-boards.com and how to reach them.",
    privacy: "Privacy policy",
    privacyDescription: "Which data catan-boards.com processes: no cookies, no tracking, only technical data from the host.",
    fields: { name: "name", street: "street and number", city: "postcode and city", email: "email" },
    missing: (field: string) => `[Add ${field}]`,
    country: "Germany",
    email: "Email",
  },
  de: {
    notice: "Impressum",
    noticeDescription: "Wer catan-boards.com betreibt und wie du uns erreichst.",
    privacy: "Datenschutzerklärung",
    privacyDescription:
      "Welche Daten catan-boards.com verarbeitet: keine Cookies, kein Tracking, nur technische Daten beim Hoster.",
    fields: { name: "Name", street: "Straße und Hausnummer", city: "PLZ und Ort", email: "E-Mail-Adresse" },
    missing: (field: string) => `[${field} eintragen]`,
    country: "Deutschland",
    email: "E-Mail",
  },
};

// Reachable from every page, but the address does not need to show up in search results.
const hidden = (meta: Metadata): Metadata => ({ ...meta, robots: { index: false, follow: true } });

export const noticeMetadata = (lang: Lang) =>
  hidden(pageMetadata(lang, LEGAL_PATHS.notice, TEXT[lang].notice, TEXT[lang].noticeDescription));

export const privacyMetadata = (lang: Lang) =>
  hidden(pageMetadata(lang, LEGAL_PATHS.privacy, TEXT[lang].privacy, TEXT[lang].privacyDescription));

function Field({ lang, field }: { lang: Lang; field: keyof typeof OWNER }) {
  const value = OWNER[field].trim();
  if (value === "") {
    return <mark className="bg-[#ebc250] px-1">{TEXT[lang].missing(TEXT[lang].fields[field])}</mark>;
  }
  if (field !== "email") return value;
  return (
    <a href={`mailto:${value}`} className="link">
      {value}
    </a>
  );
}

function Address({ lang }: { lang: Lang }) {
  return (
    <address className="not-italic">
      <Field lang={lang} field="name" />
      <br />
      <Field lang={lang} field="street" />
      <br />
      <Field lang={lang} field="city" />
      <br />
      {TEXT[lang].country}
      <br />
      {TEXT[lang].email}: <Field lang={lang} field="email" />
    </address>
  );
}

function Page({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <article className="max-w-prose space-y-4 [&_h2]:pt-6 [&_h2]:text-2xl [&_h2]:font-bold">
      <h1 className="text-4xl font-extrabold hyphens-auto">{heading}</h1>
      {children}
    </article>
  );
}

export function NoticeView({ lang }: { lang: Lang }) {
  return (
    <Page heading={TEXT[lang].notice}>
      {lang === "de" ? (
        <>
          <p>Angaben gemäß § 5 DDG</p>
          <Address lang="de" />
          <h2>Marken</h2>
          <p>
            Diese Website ist ein unabhängiges Fanprojekt und steht in keiner Verbindung zur CATAN GmbH. CATAN ist eine Marke
            ihres Inhabers und wird hier nur genannt, um das Spiel zu bezeichnen, für das die Bretter gedacht sind.
          </p>
        </>
      ) : (
        <>
          <p>Information according to Section 5 of the German Digital Services Act (DDG)</p>
          <Address lang="en" />
          <h2>Trademarks</h2>
          <p>
            This website is an independent fan project and is not affiliated with CATAN GmbH. CATAN is a trademark of its owner
            and is only mentioned to name the game these boards are made for.
          </p>
        </>
      )}
    </Page>
  );
}

export function PrivacyView({ lang }: { lang: Lang }) {
  return <Page heading={TEXT[lang].privacy}>{lang === "de" ? <GermanPrivacy /> : <EnglishPrivacy />}</Page>;
}

function VercelLink({ children }: { children: React.ReactNode }) {
  return (
    <a href="https://vercel.com/legal/privacy-policy" className="link" rel="noopener">
      {children}
    </a>
  );
}

function GermanPrivacy() {
  return (
    <>
      <p className="text-lg">
        Diese Website setzt keine Cookies, nutzt keine Analyse- oder Werbedienste und hat keine Nutzerkonten. Verarbeitet werden
        nur die technischen Daten, ohne die sich keine Website ausliefern lässt.
      </p>
      <h2>Verantwortlich</h2>
      <Address lang="de" />
      <h2>Aufruf der Website</h2>
      <p>
        Die Website liegt bei Vercel Inc. in den USA. Wenn du eine Seite aufrufst, verarbeitet Vercel in unserem Auftrag
        technische Daten, darunter deine IP-Adresse, Datum und Uhrzeit, die aufgerufene Adresse sowie Angaben zu Browser und
        Betriebssystem. Das ist nötig, um die Seite auszuliefern und sie vor Angriffen zu schützen.
      </p>
      <p>
        Rechtsgrundlage ist Art. 6 Abs. 1 Buchst. f DSGVO. Unser berechtigtes Interesse ist der sichere und zuverlässige Betrieb
        der Website. Die Daten werden gelöscht, sobald sie dafür nicht mehr gebraucht werden.
      </p>
      <p>
        Dabei können Daten in die USA übertragen werden. Vercel ist nach eigenen Angaben unter dem EU-US Data Privacy Framework
        zertifiziert. Mehr dazu steht in der <VercelLink>Datenschutzerklärung von Vercel</VercelLink>.
      </p>
      <h2>Generator und Brettprüfung</h2>
      <p>
        Beide rechnen vollständig in deinem Browser. Bretter, die du dort erzeugst oder einträgst, werden nicht an uns
        übertragen. Öffnest du einen Link, der ein Brett enthält, ist es Teil der aufgerufenen Adresse.
      </p>
      <h2>Schriften</h2>
      <p>Die Schriften werden mit der Website ausgeliefert. Eine Verbindung zu Google wird dafür nicht aufgebaut.</p>
      <h2>Kontakt per E-Mail</h2>
      <p>
        Schreibst du uns, verwenden wir deine Angaben nur, um deine Nachricht zu beantworten (Art. 6 Abs. 1 Buchst. f DSGVO).
        Danach löschen wir sie, sofern keine gesetzlichen Aufbewahrungspflichten bestehen.
      </p>
      <h2>Deine Rechte</h2>
      <p>
        Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit.
        Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel an deinem Wohnort.
      </p>
      <p className="font-semibold">
        Widerspruchsrecht: Du kannst der Verarbeitung auf Grundlage von Art. 6 Abs. 1 Buchst. f DSGVO jederzeit aus Gründen
        widersprechen, die sich aus deiner besonderen Situation ergeben. Eine E-Mail genügt.
      </p>
    </>
  );
}

function EnglishPrivacy() {
  return (
    <>
      <p className="text-lg">
        This website sets no cookies, uses no analytics or advertising services and has no user accounts. It only processes the
        technical data without which no website can be delivered.
      </p>
      <h2>Controller</h2>
      <Address lang="en" />
      <h2>Visiting the website</h2>
      <p>
        The website is hosted by Vercel Inc. in the USA. When you open a page, Vercel processes technical data on our behalf,
        including your IP address, the date and time, the address you opened, and details about your browser and operating
        system. This is needed to deliver the page and to protect it against attacks.
      </p>
      <p>
        The legal basis is Art. 6(1)(f) GDPR. Our legitimate interest is running the website safely and reliably. The data is
        deleted as soon as it is no longer needed for this.
      </p>
      <p>
        Data may be transferred to the USA. Vercel states that it is certified under the EU-US Data Privacy Framework. You can
        find more in <VercelLink>Vercel&apos;s privacy policy</VercelLink>.
      </p>
      <h2>Generator and checker</h2>
      <p>
        Both run entirely in your browser. Boards you generate or enter there are not sent to us. If you open a link that
        contains a board, the board is part of the address you open.
      </p>
      <h2>Fonts</h2>
      <p>The fonts are delivered with the website. No connection to Google is made for them.</p>
      <h2>Contact by email</h2>
      <p>
        If you write to us, we only use your details to answer your message (Art. 6(1)(f) GDPR). We delete them afterwards unless
        the law requires us to keep them.
      </p>
      <h2>Your rights</h2>
      <p>
        You have the right to access, rectification, erasure, restriction of processing and data portability. You can also
        complain to a data protection authority, for example where you live.
      </p>
      <p className="font-semibold">
        Right to object: you can object at any time to processing based on Art. 6(1)(f) GDPR, on grounds relating to your
        particular situation. An email is enough.
      </p>
    </>
  );
}
