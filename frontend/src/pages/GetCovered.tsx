import { Link } from 'react-router-dom';
import { CtaBand } from '../components/CtaBand';
import { Reveal } from '../components/Reveal';
import { Seo } from '../components/Seo';
import { site } from '../config/site';
import { thousands } from '../lib/format';
import { useMeta, useMetaFailed } from '../lib/meta';
import { Unavailable } from '../components/Unavailable';

const FAQS = [
  ['Who provides the cover?', `${site.name} offers cash funeral cover through the ${site.scheme}, a member of Moroka Group, underwritten by ${site.underwriter}. The cover pays a lump sum towards funeral expenses, according to the cover option you choose.`],
  ['Who can apply for a funeral policy?', 'Any South African resident between 18 and 64 years old with a valid SA ID or passport can apply as the main member. Members aged 65 to 84 can also be covered at the premiums shown below. Over 84? Call us for a special quotation.'],
  ['Is there a waiting period?', 'Yes. A 6-month waiting period applies to all policies, and a 12-month waiting period applies to suicide. There is no waiting period for accidental death. Your cover is confirmed once your first premium is received. If you are replacing a policy you already have elsewhere, the underwriter may approve a waiver of the waiting period.'],
  ['Which family members can I cover?', 'Your spouse and up to 6 children. Children are covered until they turn 21, or 24 if they study full-time, and disabled children are covered for life with proof from a medical practitioner. The Extended Family Plan adds up to 4 parents, parents-in-law or grandparents under 84, and up to 4 other family members under 64 whom you fully support, such as uncles, aunts, siblings, cousins or children over 21. You must have an insurable interest in the extended family members you cover, and their cover may not be more than the main member\'s cover.'],
  ['What happens if I miss a payment?', 'If two premiums are missed, the policy is cancelled automatically, and you have 3 months to reinstate it. A rejected debit order carries a resubmission fee of R39.90. If your policy lapses and you rejoin later, new waiting periods apply.'],
  ['How do I claim, and how quickly is it paid?', 'Claims are made on our claim form, together with the supporting documents listed on it. We help you with the paperwork. Once we receive all the required documents, valid claims are paid within 48 hours.'],
  ['How will you contact me about my policy?', 'By phone, email, SMS or WhatsApp, using the details on your application. Let us know whenever your contact details change.'],
  ['What documents do I need to apply?', "Only your ID number, the ID numbers of the family members to be covered, your beneficiary's details, proof of banking details for the debit order and proof of address for the main member. A consultant will help you set up your payment."],
  ['Can I add family members later?', 'Yes. Contact us at any time to add or remove dependants or to upgrade your plan.'],
  ['Are there optional extra benefits?', 'Yes. Optional extras include a death notification design, an A3 enlarged photo of the deceased, a R250 airtime voucher per claim, complete burial combo benefits, repatriation, utensil rentals, décor and catering, and cleaning services after the funeral. These are quoted separately, and may not be more than the main member\'s cover and benefits.'],
];

// Monthly premiums from the scheme's 2026 brochure. Columns are cover options A–D.
const COVER = ['R10 000', 'R15 000', 'R20 000', 'R30 000'];
const PRICES: { title: string; rows: [string, string, number[]][] }[] = [
  {
    title: 'Main member aged 18 – 64',
    rows: [
      ['Single', 'Member only', [50, 70, 80, 105]],
      ['Family', 'Member, spouse and up to 6 children under 21', [70, 90, 110, 150]],
      ['Extended Family', 'Family, plus 4 parents under 84 and 4 other members under 64', [125, 165, 225, 340]],
    ],
  },
  {
    title: 'Main member aged 65 – 84',
    rows: [
      ['Single', 'Member only', [65, 85, 105, 135]],
      ['Family', 'Member, spouse and up to 6 children under 21', [95, 105, 130, 170]],
      ['Extended Family', 'Family, plus 4 parents under 84 and 4 other members under 64', [165, 220, 265, 380]],
    ],
  },
];
// Premium per person for an extended family member, by their age.
const EXTENDED: [string, number[]][] = [
  ['Under 30', [30, 35, 45, 70]],
  ['30 – 39', [55, 80, 100, 150]],
  ['40 – 49', [65, 95, 120, 180]],
  ['50 – 59', [80, 110, 145, 210]],
  ['60 – 64', [95, 139, 185, 270]],
  ['65 – 69', [115, 165, 220, 330]],
  ['70 – 74', [170, 245, 330, 480]],
  ['75 – 79', [230, 340, 450, 670]],
  ['80 – 84', [360, 520, 690, 1030]],
];
// Most that is paid out when a child dies, by the child's age.
const CHILDREN: [string, number[]][] = [
  ['Stillbirth to 11 months', [1250, 1875, 2500, 3750]],
  ['1 to 5 years', [2500, 3750, 5000, 7500]],
  ['6 to 13 years', [5000, 7500, 10000, 15000]],
  ['14 to 21 years', [10000, 15000, 20000, 30000]],
];

// One row label: a bold name, with an optional description under it.
type Row = [label: string, values: number[], note?: string];

function PriceTable({ caption, first, rows }: { caption: string; first: string; rows: Row[] }) {
  return (
    <figure className="price-table">
      <figcaption className="price-table__title">{caption}</figcaption>
      <div className="price-table__scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">{first}</th>
            {COVER.map((c, i) => <th scope="col" key={c}>Option {'ABCD'[i]}<small>{c} cover</small></th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, values, note]) => (
            <tr key={label}>
              <th scope="row">{label}{note && <small>{note}</small>}</th>
              {values.map((v, i) => <td key={i}>R{thousands(v)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <p className="price-table__hint" aria-hidden="true">Swipe the table to see all four options &rarr;</p>
    </figure>
  );
}

export function GetCovered() {
  const meta = useMeta();
  const metaFailed = useMetaFailed();
  const minPremium = meta ? Math.min(...meta.plans.map((p) => p.premium)) : 95;

  return (
    <>
      <Seo
        title={`Funeral Plans & Prices | Get Covered | ${site.name}`}
        description={`Compare ${site.name} funeral plans: single, family and extended family cover from R${minPremium} per month. No medical examinations, claims paid within 48 hours.`}
        path="/get-covered"
      />

      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Get covered</p>
          <h1 className="page-hero__title">Funeral plans for every family</h1>
          <p className="page-hero__lead">
            Simple, transparent cover from R{minPremium} per month. Compare our plans below, then apply online in minutes.
          </p>
        </div>
      </section>

      <section className="section" id="plans" aria-labelledby="plans-title">
        <div className="container">
          <Reveal as="header" className="section__head">
            <p className="eyebrow">Our funeral plans</p>
            <h2 className="section__title" id="plans-title">Cover that fits your family</h2>
            <p className="section__lead">No hidden fees and no medical examinations. Choose the cover that suits you.</p>
          </Reveal>
          {metaFailed && !meta && <Unavailable what="our plans" />}
          <Reveal className="plans">
            {meta?.plans.map((p) => (
              <article key={p.id} className={`plan-card${p.featured ? ' plan-card--featured' : ''}`}>
                {p.featured && <span className="plan-card__badge">Most popular</span>}
                <h3 className="plan-card__name">{p.name}</h3>
                <p className="plan-card__summary">{p.summary}</p>
                <p className="plan-card__price">
                  <span className="plan-card__from">from</span> R{thousands(p.premium)}
                  <span className="plan-card__per">/month</span>
                </p>
                <p className="plan-card__cover">R{thousands(p.cover)} cover</p>
                <ul className="plan-card__features">
                  {p.features.map((f) => <li key={f}>{f}</li>)}
                </ul>
                <Link className={`btn ${p.featured ? 'btn--gold' : 'btn--outline'} btn--block`} to={`/apply?plan=${p.id}`}>
                  Apply for this plan
                </Link>
              </article>
            ))}
          </Reveal>
          <p className="fineprint">Prices shown are for R10 000 cover. Choose up to R30 000 cover &mdash; see all prices below. Terms and conditions apply.</p>
        </div>
      </section>

      <section className="section section--light" id="prices" aria-labelledby="prices-title">
        <div className="container">
          <Reveal as="header" className="section__head">
            <p className="eyebrow">Prices</p>
            <h2 className="section__title" id="prices-title">Monthly premiums by cover option</h2>
            <p className="section__lead">Choose cover of R10 000, R15 000, R20 000 or R30 000. The premium depends on your plan, your cover and the main member&rsquo;s age.</p>
          </Reveal>
          {PRICES.map((t) => (
            <PriceTable key={t.title} caption={t.title} first="Plan" rows={t.rows.map(([name, who, v]): Row => [name, v, who])} />
          ))}
          <PriceTable caption="Extended family members, per person, by age" first="Age" rows={EXTENDED} />
          <PriceTable caption="Most paid out for a child, by the child's age" first="Child's age" rows={CHILDREN} />
          <p className="fineprint">Over 84? Call us for a special quotation. Extended family cover may not be more than the main member&rsquo;s cover.</p>
          <p className="fineprint">{site.coverNote} Terms and conditions apply.</p>
        </div>
      </section>

      <section className="section" aria-labelledby="how-title">
        <div className="container">
          <Reveal as="header" className="section__head">
            <p className="eyebrow">How it works</p>
            <h2 className="section__title" id="how-title">Covered in three simple steps</h2>
          </Reveal>
          <Reveal as="ol" className="steps">
            <li className="step">
              <span className="step__num">01</span>
              <h3 className="step__title">Choose a plan</h3>
              <p>Compare our single, family and extended family plans and pick the cover that is right for you.</p>
            </li>
            <li className="step">
              <span className="step__num">02</span>
              <h3 className="step__title">Apply online</h3>
              <p>Fill in our secure application form with your details, your family members and your beneficiary.</p>
            </li>
            <li className="step">
              <span className="step__num">03</span>
              <h3 className="step__title">We confirm your cover</h3>
              <p>A consultant calls you to confirm your details and set up your payment. Your cover starts from your first premium.</p>
            </li>
          </Reveal>
        </div>
      </section>

      <section className="section section--dark-alt" aria-labelledby="faq-title">
        <div className="container container--narrow">
          <Reveal as="header" className="section__head">
            <p className="eyebrow">Questions</p>
            <h2 className="section__title" id="faq-title">Frequently asked questions</h2>
          </Reveal>
          <Reveal className="faq">
            {FAQS.map(([q, a]) => (
              <details className="faq__item" key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </Reveal>
        </div>
      </section>

      <CtaBand title="Ready to apply?" text="It takes less than 10 minutes. No medical exams, no paperwork.">
        <Link className="btn btn--dark btn--lg" to="/apply">Apply now</Link>
        <Link className="btn btn--dark-outline btn--lg" to="/contact">Ask us a question</Link>
      </CtaBand>
    </>
  );
}
