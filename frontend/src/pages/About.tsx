import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CtaBand } from '../components/CtaBand';
import { Icon, type IconName } from '../components/Icon';
import { Reveal } from '../components/Reveal';
import { Seo } from '../components/Seo';
import { Slideshow, type Slide } from '../components/Slideshow';
import { mapLink, site } from '../config/site';

const VALUES = [
  ['Dignity', 'We treat every family and every life with the utmost respect.'],
  ['Integrity', 'Clear terms, honest advice and no hidden surprises.'],
  ['Compassion', 'We listen, we support and we walk the journey with you.'],
  ['Reliability', 'Fast claims and a team you can reach day or night.'],
];

const BENEFITS: { label: string; icon: IconName }[] = [
  { label: 'Funeral arrangements & document preparation', icon: 'heart' },
  { label: 'Transport of the deceased and family', icon: 'car' },
  { label: 'Repatriation within South Africa', icon: 'pin' },
  { label: 'Tombstone benefit', icon: 'tombstone' },
  { label: 'Memorial programmes', icon: 'book' },
  { label: 'Cash payout to your beneficiary (cash plans)', icon: 'wallet' },
];

const SLIDES: Slide[] = [
  {
    label: 'About us',
    content: (
      <AboutSlide
        art={<img className="medallion__emblem" src="/img/emblem.png" alt="" width={400} height={190} />}
        eyebrow="About us"
        title="Caring for families, honouring lives"
        heading="h1"
        script={site.tagline}
        text="Every person deserves a dignified farewell, and every family deserves support without financial stress."
      >
        <Link className="btn btn--gold btn--lg" to="/apply">Apply for cover</Link>
        <a className="btn btn--outline btn--lg" href="#our-story">Our story</a>
      </AboutSlide>
    ),
  },
  {
    label: 'Here day and night',
    content: (
      <AboutSlide
        art={<><span className="medallion__big">24/7</span><span className="medallion__small">Pick-ups</span></>}
        eyebrow="Always here"
        title="Here for you"
        text="When a loved one passes and you choose us to serve you, the journey of remembrance and planning a farewell begins. We come to you, care for your loved one with dignity and guide your family through every step."
      >
        <a className="btn btn--gold btn--lg" href={site.officeLink}><Icon name="phone" /> Call {site.office}</a>
        <Link className="btn btn--outline btn--lg" to="/contact">Other ways to reach us</Link>
      </AboutSlide>
    ),
  },
  {
    label: 'Claims paid in 48 hours',
    content: (
      <AboutSlide
        art={<><span className="medallion__big">48h</span><span className="medallion__small">Claims paid</span></>}
        eyebrow="Cover you can count on"
        title="Claims paid within 48 hours"
        text="Simple plans with no medical examinations, and fast payouts when your family needs them most."
      >
        <Link className="btn btn--gold btn--lg" to="/get-covered">See our plans</Link>
        <Link className="btn btn--outline btn--lg" to="/apply">Apply online</Link>
      </AboutSlide>
    ),
  },
  {
    label: 'Visit us in Danville',
    content: (
      <AboutSlide
        art={<><Icon name="pin" /><span className="medallion__small">Danville, Pretoria</span></>}
        eyebrow="A local team"
        title="Visit us in Danville"
        text={`Find us at ${site.street}, ${site.suburb}. Open ${site.hours}.`}
      >
        <a className="btn btn--gold btn--lg" href={mapLink} target="_blank" rel="noopener"><Icon name="pin" /> Get directions</a>
        <Link className="btn btn--outline btn--lg" to="/contact">Contact us</Link>
      </AboutSlide>
    ),
  },
];

function AboutSlide({ art, eyebrow, title, heading = 'h2', script, text, children }: {
  art: ReactNode;
  eyebrow: string;
  title: string;
  heading?: 'h1' | 'h2';
  script?: string;
  text: string;
  children: ReactNode;
}) {
  const Heading = heading;
  return (
    <div className="container about-slide">
      <div className="about-slide__text">
        <p className="eyebrow">{eyebrow}</p>
        <Heading className="about-slide__title">{title}</Heading>
        {script && <p className="script about-slide__script">{script}</p>}
        <p className="about-slide__lead">{text}</p>
        <div className="about-slide__actions">{children}</div>
      </div>
      <div className="about-slide__art" aria-hidden="true">
        <div className="medallion">{art}</div>
      </div>
    </div>
  );
}

export function About() {
  return (
    <>
      <Seo
        title={`About Us | ${site.name}, Serving Gauteng`}
        description={`Learn about ${site.name} - a caring funeral home based in Danville, Pretoria, helping families across Gauteng lay loved ones to rest with class and dignity.`}
        path="/about"
      />

      <Slideshow className="about-show" label="About Astute Funerals" slides={SLIDES} />

      <section className="section" id="our-story">
        <div className="container split">
          <Reveal className="split__text">
            <p className="eyebrow">Our story</p>
            <h2 className="section__title">Rooted in Danville, serving Gauteng</h2>
            <p>
              {site.name} was founded to give South African families affordable, dependable funeral services and funding options
              that suit everyone. We know that losing a loved one is one of life's hardest moments, and that the cost of a
              funeral should never add to that burden.
            </p>
            <p>
              We serve families across Gauteng with simple plans,
              honest advice and fast claim payouts &mdash; so that you can focus on celebrating the life of the person you
              have lost.
            </p>
            <Link className="btn btn--gold" to="/apply">Apply for cover</Link>
          </Reveal>
          <Reveal className="split__aside">
            <div className="stat-panel">
              <div className="stat-panel__item"><span className="stat-panel__num">48h</span><span>Claims payout</span></div>
              <div className="stat-panel__item"><span className="stat-panel__num">24/7</span><span>Emergency pick-ups</span></div>
              <div className="stat-panel__item"><span className="stat-panel__num">3</span><span>Plans to choose from</span></div>
              <div className="stat-panel__item"><span className="stat-panel__num">0</span><span>Medical exams</span></div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section--light">
        <div className="container">
          <Reveal className="mission">
            <article className="mission__card">
              <h2 className="mission__title">Our mission</h2>
              <p>To provide affordable, transparent funeral cover and compassionate service that allow every family to lay their loved ones to rest with dignity.</p>
            </article>
            <article className="mission__card">
              <h2 className="mission__title">Our vision</h2>
              <p>To be the most trusted funeral cover provider in the communities we serve &mdash; known for keeping our promises when families need us most.</p>
            </article>
          </Reveal>

          <Reveal as="header" className="section__head">
            <p className="eyebrow">Our values</p>
            <h2 className="section__title">What we stand for</h2>
          </Reveal>
          <Reveal className="values">
            {VALUES.map(([title, text], i) => (
              <div className="value" key={title}>
                <span className="value__num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="value__title">{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal as="header" className="section__head">
            <p className="eyebrow">Benefits</p>
            <h2 className="section__title">What our policy can help with</h2>
            <p className="section__lead">Depending on your plan, your cover can be used for the services your family needs.</p>
          </Reveal>
          <Reveal as="ul" className="benefits">
            {BENEFITS.map((b) => (
              <li key={b.label}>
                <Link className="benefits__link" to="/get-covered">
                  <span className="benefits__icon"><Icon name={b.icon} /></span>
                  {b.label}
                  <span className="benefits__more">See plans &rarr;</span>
                </Link>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <CtaBand title="Ready to protect your family?" text="Speak to a consultant or apply online in minutes.">
        <Link className="btn btn--dark btn--lg" to="/apply">Apply now</Link>
        <Link className="btn btn--dark-outline btn--lg" to="/contact">Contact us</Link>
      </CtaBand>
    </>
  );
}
