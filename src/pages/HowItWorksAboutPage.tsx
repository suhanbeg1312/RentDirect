import { useApp } from '../context/AppContext.tsx';

interface HowItWorksAboutPageProps {
  mode: 'how-it-works' | 'about';
}

export function HowItWorksAboutPage({ mode }: HowItWorksAboutPageProps) {
  const { navigate } = useApp();

  if (mode === 'how-it-works') {
    const steps = [
      {
        num: '01. Register',
        who: 'Student or PG Owner',
        detail:
          'Students sign in to save shortlists, reveal owner contacts, and record move-in terms. PG owners create accounts to list rooms with transparent charges.',
      },
      {
        num: '02. Review',
        who: 'Rule-Based & Moderator Checks',
        detail:
          'Listings run through preliminary rule-based checks (photos, address length, rent outlier check, duplicate phone/image references) before moderator review.',
      },
      {
        num: '03. Search & Explore',
        who: 'Smart Discovery',
        detail:
          'Filter independent PGs by city, college distance (OpenStreetMap), rent range, food availability, and 360° equirectangular panorama tours where uploaded.',
      },
      {
        num: '04. Compare & Budget',
        who: 'Cost Confidence & Scoring',
        detail:
          'Compare 2–4 properties side by side with configurable weights and calculate monthly recurring costs separately from refundable deposits.',
      },
      {
        num: '05. Connect',
        who: 'Access-Controlled Enquiry',
        detail:
          'Signed-in students unlock owner phone and email contact details and inspect house rules before visiting.',
      },
      {
        num: '06. Document Move-In',
        who: 'Consent-First Records',
        detail:
          'Save timestamped move-in condition photos, agreed rent, and deposit figures—shareable with parents via a read-only link on student consent.',
      },
      {
        num: '07. Manage & Move Out',
        who: 'Clarity at Settlement',
        detail:
          'Reference the original move-in condition checklist and agreed deposit terms at move-out to reduce disputes.',
      },
    ];

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="space-y-3 border-b border-slate-200 pb-6">
          <h1 className="text-3xl font-display font-semibold text-slate-900 tracking-tight">
            How RentDirect Works
          </h1>
          <p className="text-base text-slate-600 max-w-2xl">
            From the first search to move-in day, RentDirect adapts the 7-stage
            student accommodation workflow defined in the original RentDirect
            proposal into an interactive decision-support platform.
          </p>
        </div>

        <div className="space-y-4">
          {steps.map((s) => (
            <div
              key={s.num}
              className="surface-card rounded-2xl p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
            >
              <div className="md:col-span-4">
                <h2 className="text-base font-semibold text-slate-900">
                  {s.num}
                </h2>
                <p className="text-xs text-teal-800 font-medium mt-0.5">
                  {s.who}
                </p>
              </div>
              <p className="md:col-span-8 text-sm text-slate-600 leading-relaxed">
                {s.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate({ name: 'explore' })}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-xl transition-colors cursor-pointer"
          >
            Explore Sample PGs
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'calculator' })}
            className="px-5 py-2.5 text-sm font-semibold text-slate-800 bg-[#1e0e15] border border-slate-300 hover:border-teal-400 rounded-xl transition-colors cursor-pointer"
          >
            Try Rental Cost Calculator
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="space-y-3 border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-display font-semibold text-slate-900 tracking-tight">
          About RentDirect
        </h1>
        <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
          RentDirect originated as a student housing project by{' '}
          <strong className="text-slate-900">Team Trinity</strong> (Richa Singh,
          Tanish Vashisht, Abhinav S. Nair, and Suhan — Voyager Coding Club, KCC
          ITM, HackIndia / 13th Protocol 2026) with one clear focus: helping
          students understand real costs, inspect listing review status, and
          keep a clear move-in record even when choosing an independent PG.
        </p>
      </div>

      {/* Problem & Target Audience */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="surface-card rounded-2xl p-6 space-y-3">
          <h2 className="text-xl font-display font-semibold text-slate-900">
            The Problem We Address
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 leading-relaxed">
            <li>· Extra charges and security deposits are difficult to compare across PGs.</li>
            <li>· Independent listings or owner contact details frequently go out of date.</li>
            <li>· Room condition is rarely documented systematically on move-in day.</li>
            <li>· Outstation students often rush decisions under short admission timelines.</li>
          </ul>
        </div>

        <div className="surface-card rounded-2xl p-6 space-y-3">
          <h2 className="text-xl font-display font-semibold text-slate-900">
            Who RentDirect Serves
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 leading-relaxed">
            <li>· Students moving away from home for undergraduate or postgraduate study.</li>
            <li>· Independent PG and room owners seeking genuine student enquiries.</li>
            <li>· College housing desks evaluating nearby accommodation options.</li>
            <li>· Parents wanting read-only visibility into agreed terms and move-in logs.</li>
          </ul>
        </div>
      </div>

      {/* Market Context & Illustrative Business Model from PDF */}
      <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="text-xl font-display font-semibold text-slate-900">
            Market Context &amp; Illustrative Business Model (From Project Brief)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            The figures below come from the original RentDirect project
            presentation and are explicitly labelled as research citations or
            planning estimates — not live platform traction.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="text-xs font-medium text-teal-800">
              Research Citation (AISHE 2023–24)
            </div>
            <div className="font-semibold text-slate-900">
              4.50 Crore Enrolled Students
            </div>
            <p className="text-xs text-slate-600">
              Higher education enrollment in India cited in the project brief,
              with an estimated 80 lakh private housing bed gap beyond campus
              hostels (planning estimate).
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="text-xs font-medium text-teal-800">
              Students &amp; Owners (Illustrative)
            </div>
            <div className="font-semibold text-slate-900">
              Free for Students · ₹500 / Move-In
            </div>
            <p className="text-xs text-slate-600">
              Planned model keeps discovery free for students; owners pay ₹500
              per confirmed move-in or optional featured passes (₹499/mo or
              ₹1,499/season).
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="text-xs font-medium text-teal-800">
              Campus Desks (Illustrative)
            </div>
            <div className="font-semibold text-slate-900">
              ₹30,000–₹50,000 / Year
            </div>
            <p className="text-xs text-slate-600">
              Estimated annual partnership tier for college housing desks to
              help incoming students shortlist transparent independent PGs.
            </p>
          </div>
        </div>
      </div>

      {/* Architecture Evolution Note */}
      <div className="bg-[radial-gradient(ellipse_at_top_right,_#7e1935_0%,_#380e1b_60%,_#180b10_100%)] text-[#fff6f8] rounded-2xl p-6 sm:p-8 space-y-3 shadow-[0_24px_56px_-24px_rgba(126,25,53,0.5)] border border-[#5e2239]">
        <h2 className="text-xl font-display font-semibold">
          Architecture Evolution in This Web Application
        </h2>
        <p className="text-sm text-[#fce3eb] leading-relaxed">
          The original hackathon MVP pitch outlined an HTML/CSS/JS + Flask +
          Firestore + Leaflet stack. To deliver a complete, self-contained
          full-stack TypeScript application in this runtime without broken
          stubs, this updated version pairs a React + TypeScript + Tailwind CSS
          frontend with an Express API server, server-side scrypt
          authentication, Leaflet + OpenStreetMap location intelligence, and
          Pannellum 360° equirectangular room tours.
        </p>
      </div>
    </div>
  );
}
