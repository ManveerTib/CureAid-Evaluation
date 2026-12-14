// About, Privacy, Terms and Corrections. Plain statements of what the site actually does.
import { STATS, LINK_CHECKED } from "../data/programs.js";
import { DEMO } from "../demo/mode.js";
import { BRAND, TAGLINE, CONTACT, linkTo } from "./lib.js";

export function About({ go }) {
  return (
    <div className="m-page">
      <article className="m-article m-about">
        <h1>{TAGLINE}</h1>
        <p className="m-article-lead">{BRAND} helps patients and caregivers find the drugmaker assistance programs behind expensive prescriptions, understand who they’re for, and take the next step. It’s free, and a student-led project from Frisco, Texas. CureAid is an independent directory. It is not a healthcare provider, pharmacy, insurer or insurance broker, and it isn’t affiliated with the programs it lists.</p>
        <div className="m-prose">
          <h2>What CureAid does</h2>
          <ul>
            <li>{DEMO ? `Lists ${STATS.programs} fictional programs covering ${STATS.medications} fictional medications from ${STATS.makers} invented sponsors.` : `Lists ${STATS.programs} assistance programs covering ${STATS.medications} medications from ${STATS.makers} drugmakers, with the official link and what we could confirm about each.`}</li>
            <li>Compares your answers with each program’s published terms, and says what still needs confirming.</li>
            <li>{DEMO ? "Shows a phone number (fictional here) and what to have ready, so a call would go smoothly." : "Gives you the official link, phone number and what to have ready, so the call goes smoothly."}</li>
          </ul>
          <h2>What it doesn’t do</h2>
          <ul>
            <li>Decide eligibility, guarantee savings, or enroll you. Every program makes its own decision.</li>
            <li>Give medical advice. Talk with your doctor or pharmacist about your treatment.</li>
            <li>Rank programs for money. Results use only your search and your answers. If CureAid is ever sponsored, it will say so, and sponsorship will never change what you see.</li>
          </ul>
          <h2>Where the information comes from</h2>
          {DEMO ? <p><b>This is the evaluation build of a student project.</b> CureAid is a website made by a student, not a company, healthcare provider or professional service. Every program, sponsor, phone number and scenario in it is fictional, written to exercise the software. None of it comes from a real program, and none of it is a statement about any real medication or organization. It exists only so staff can judge how the tool behaves, and must not be used to make real healthcare or financial assistance decisions.</p> : <p>Program details were first compiled from drugmakers’ own patient-support pages and then compared with each program’s official page by an automated read in December 2026. No person has reviewed that comparison yet, so each program says what could and couldn’t be confirmed: “not verified” means we haven’t matched it to the official page, and a phone number or cost is left out when our two sources disagreed. Official links were last checked on {new Date(LINK_CHECKED + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}; when a page has moved we say so. Terms change, so always confirm with the program.</p>}
          <h2>Contact</h2>
          <p>Spotted something out of date or wrong? <a {...linkTo(go, "corrections")}>Send a correction</a>.</p>
        </div>
        <a className="m-btn m-btn-primary" {...linkTo(go, "programs")}>Find a program</a>
      </article>
    </div>
  );
}

export function Privacy() {
  return (
    <div className="m-page">
      <article className="m-article">
        <h1>Privacy</h1>
        <p className="m-article-lead">CureAid has no accounts and doesn’t collect what you type. What you search for and the answers you give are used in your browser only.</p>
        <div className="m-prose">
          <h2>What stays in your browser</h2>
          <p>Medication and condition searches, and your answers about insurance and household, are processed on your device to filter the program list. They aren’t sent to CureAid or any other service, aren’t saved to your browser’s storage, and are gone when you close or reload the page.</p>
          <p>Search words you type do appear in the page address after the <code>#</code>, so they can end up in your browser history, and in a link if you share it. Anything after the <code>#</code> isn’t sent to a server.</p>
          <h2>What CureAid doesn’t do</h2>
          <ul>
            <li>No accounts, sign-in or saved profiles.</li>
            <li>No advertising, analytics or tracking tools. No cookies are set by CureAid.</li>
            <li>No uploads. CureAid never asks for medical records, insurance cards, ID or financial documents, and never submits an application for you.</li>
          </ul>
          <h2>Outside services</h2>
          <ul>
            <li><b>Web hosting.</b> {DEMO ? "This evaluation build loads everything, including its fonts, from the place it is hosted (your own computer, if you ran it locally) and nothing from other sites. Whoever hosts it can see your IP address and browser details, as any host can." : "The page loads everything, including its fonts, from the same host and nothing from other sites. The site is served by GitHub Pages. Like any host, GitHub receives your IP address and browser details when the page loads, under its own privacy statement."}</li>
            <li><b>Program websites.</b> {DEMO ? "There are none: this build has no links to outside sites, and no real program." : "Every “Apply” link goes to the drugmaker or foundation’s own site. What you enter there goes to them and is covered by their privacy policy."}</li>
          </ul>
          <h2>Contacting us</h2>
          <p>There is no contact form and no contact email yet. If an address is added later, anything you send will reach us along with your email address, so please don’t include medical or financial details.</p>
          <p className="m-note-soft">CureAid isn’t a healthcare provider and doesn’t claim to be covered by or compliant with health privacy laws such as HIPAA. This policy describes what the site does today and may change; changes will be posted here.</p>
        </div>
      </article>
    </div>
  );
}

export function Terms({ go }) {
  return (
    <div className="m-page">
      <article className="m-article">
        <h1>Terms of use</h1>
        <p className="m-article-lead">CureAid is an information tool. Please read this before relying on anything here.</p>
        <div className="m-prose">
          <h2>Information only</h2>
          <p>CureAid is an independent directory of financial assistance programs. It is not a healthcare provider, medical adviser, pharmacy, insurer or insurance broker, and it doesn’t manage patient cases. Nothing here is medical, legal, insurance or financial advice. Talk with your doctor or pharmacist about your treatment, and don’t change or stop a medication because of anything on this site.</p>
          <h2>No guarantees</h2>
          <p>A program that “may match” your answers is only a place to start. CureAid can’t tell you whether you’re eligible, whether funding is available, how much you’ll save, or whether an application will be approved. Only the program decides, using its current terms.</p>
          <h2>Applying</h2>
          <p>Applications are made only on the official program’s website or phone line. CureAid doesn’t submit applications or accept documents for you. If anything is unclear, confirm with the program before you apply.</p>
          <h2>Accuracy</h2>
          <p>Program terms change. Each program shows when we last checked it; that date is when a link or listing was last reviewed, not a promise that terms haven’t changed since. Program names and trademarks belong to their owners. CureAid isn’t endorsed by or affiliated with them. If you find an error, <a {...linkTo(go, "corrections")}>tell us</a>.</p>
          <h2>Use at your own risk</h2>
          <p>The site is provided as is, without warranties, and CureAid isn’t responsible for decisions made using it or for the content of other websites. These terms are a draft and haven’t been reviewed by a lawyer.</p>
        </div>
      </article>
    </div>
  );
}

export function Corrections({ go }) {
  const subject = encodeURIComponent("CureAid correction");
  const body = encodeURIComponent("Program name:\nWhat’s wrong:\nLink to the official page that shows it:\n\n(Please don’t include medical or financial details about yourself.)");
  return (
    <div className="m-page">
      <article className="m-article">
        <h1>Send a correction</h1>
        <p className="m-article-lead">If a program’s terms, link or phone number is out of date or wrong, tell us and we’ll check it against the official source.</p>
        <div className="m-prose">
          {CONTACT
            ? <p>Email <a href={`mailto:${CONTACT}?subject=${subject}&body=${body}`}>{CONTACT}</a> with the program name, what’s wrong, and a link to the official page that shows the right information. We review corrections against the program’s own published terms before changing anything.</p>
            : <p className="m-note-soft"><b>No contact address is set up yet.</b> CureAid doesn’t have a confirmed, monitored email for corrections at the moment, so please don’t rely on this page to reach us. Until one is added, the program’s own website and phone line are the authority on its terms. Always confirm there.</p>}
          <p>Please don’t include your name, diagnosis, medications, insurance or income. We don’t need them to fix a listing.</p>
          <p>Program owners will be able to ask for a listing to be corrected or removed through the same address once it exists.</p>
        </div>
        <a className="m-btn m-btn-primary" {...linkTo(go, "programs")}>Back to programs</a>
      </article>
    </div>
  );
}
