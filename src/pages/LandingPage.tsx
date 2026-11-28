import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { PropertyCard } from '../components/PropertyCard.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { useApp } from '../context/AppContext.tsx';
import { SAMPLE_IMAGES, SAMPLE_TESTIMONIALS } from '../shared/sampleData.ts';

export function LandingPage() {
  const {
    navigate,
    properties,
    colleges,
    selectedCollegeId,
    setSelectedCollegeId,
    setStudentPrefs,
    openTour,
  } = useApp();

  const [locationQuery, setLocationQuery] = useState('');
  const [maxBudget, setMaxBudget] = useState<string>('15000');

  const featured = properties
    .filter((p) => p.listingStatus === 'approved')
    .slice(0, 3);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const budgetNum = Number(maxBudget);
    if (Number.isFinite(budgetNum) && budgetNum > 0) {
      setStudentPrefs((prev) => ({
        ...prev,
        collegeId: selectedCollegeId,
        monthlyBudget: budgetNum,
      }));
    }
    navigate({
      name: 'explore',
      query: locationQuery.trim() || undefined,
      collegeId: selectedCollegeId,
      maxBudget: Number.isFinite(budgetNum) && budgetNum > 0 ? budgetNum : undefined,
    });
  };

  const handleHeroMatch = () => {
    const budgetNum = Number(maxBudget);
    setStudentPrefs((prev) => ({
      ...prev,
      collegeId: selectedCollegeId,
      monthlyBudget:
        Number.isFinite(budgetNum) && budgetNum > 0 ? budgetNum : prev.monthlyBudget,
    }));
    navigate({ name: 'match' });
  };

  return (
    <div className="space-y-24 pb-12">
      {/* Hero Section */}
      <section className="bg-[radial-gradient(ellipse_at_top_right,_#4d1224_0%,_#1a0b11_48%,_#0d0609_100%)] border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-7">
              <div className="space-y-4">
                <p className="text-xs font-medium text-teal-800 tracking-wide">
                  Smart Student Housing Platform · Independent PGs &amp; Hostels
                </p>
                <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-semibold text-slate-900 tracking-[-0.025em] leading-[1.1] text-balance">
                  Find Your Space. Know Your Costs. Move With Confidence.
                </h1>
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Discover student-friendly PGs and rental spaces, compare actual
                  living costs, and explore accommodation before making a
                  decision.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate({ name: 'explore' })}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-xl transition-colors duration-200 cursor-pointer"
                >
                  <span>Explore Student PGs</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleHeroMatch}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-[#1e0e15] border border-slate-300 hover:border-teal-400 rounded-xl transition-colors duration-200 cursor-pointer"
                >
                  <span>Get Housing Match</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'calculator' })}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-teal-800 hover:text-teal-900 transition-colors cursor-pointer"
                >
                  <span>Cost Calculator</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[290px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200/90 bg-slate-100 shadow-[0_24px_54px_-24px_rgba(240,146,176,0.22)]">
                <SafeImage
                  src={SAMPLE_IMAGES.heroRoom}
                  alt="Sunlit student study bedroom with oak desk and greenery outside"
                  fallbackTitle="Sample Student Room Preview"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width Search Bar anchored below hero split */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-12 bg-[#180b10]/95 backdrop-blur-sm border border-slate-200 rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end shadow-[0_18px_48px_-18px_rgba(240,146,176,0.16)]"
          >
            <div className="lg:col-span-4 space-y-1.5">
              <label
                htmlFor="hero-location"
                className="block text-xs font-medium text-slate-700"
              >
                City or Locality
              </label>
              <input
                id="hero-location"
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="e.g. Knowledge Park, Kamla Nagar, Pune"
                className="w-full h-11 px-3.5 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400"
              />
            </div>

            <div className="lg:col-span-4 space-y-1.5">
              <label
                htmlFor="hero-college"
                className="block text-xs font-medium text-slate-700"
              >
                Near College / Campus
              </label>
              <select
                id="hero-college"
                value={selectedCollegeId}
                onChange={(e) => setSelectedCollegeId(e.target.value)}
                className="w-full h-11 px-3.5 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400"
              >
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortName} ({c.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 space-y-1.5">
              <label
                htmlFor="hero-budget"
                className="block text-xs font-medium text-slate-700"
              >
                Max Monthly Rent
              </label>
              <select
                id="hero-budget"
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
                className="w-full h-11 px-3.5 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400"
              >
                <option value="8000">Up to ₹8,000</option>
                <option value="10000">Up to ₹10,000</option>
                <option value="12000">Up to ₹12,000</option>
                <option value="15000">Up to ₹15,000</option>
                <option value="25000">Up to ₹25,000</option>
              </select>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-1.5">
              <button
                type="submit"
                className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-xl transition-colors duration-200 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Search PGs</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Why RentDirect — Asymmetric Bento Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-2 mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
            Built to remove guesswork from independent PG searches
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Independent student rooms rarely disclose complete charges or
            standardize inspection records. RentDirect brings clarity before you
            pay a deposit.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 surface-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-2.5">
              <h3 className="text-xl font-semibold text-slate-900">
                01. Transparent Cost Breakdown &amp; Confidence Labels
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                Every charge—base rent, security deposit, electricity meter
                estimate, maintenance, food, and broadband—is explicitly marked
                as Confirmed, Estimated, or Not provided so hidden expenses
                never surprise you mid-semester.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-slate-500">
                Separates refundable deposits from recurring monthly outgoings
              </div>
              <button
                type="button"
                onClick={() => navigate({ name: 'calculator' })}
                className="text-sm font-semibold text-teal-800 hover:text-teal-900 cursor-pointer"
              >
                Open Cost Calculator →
              </button>
            </div>
          </div>

          <div className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-2.5">
              <h3 className="text-xl font-semibold text-slate-900">
                02. Student Housing Match &amp; Comparison
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Score properties transparently against your budget, campus
                distance, meals, and amenities—then compare 2 to 4 shortlisted
                PGs side by side.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'match' })}
              className="mt-6 text-sm font-semibold text-teal-800 hover:text-teal-900 text-left cursor-pointer"
            >
              Open Match Engine →
            </button>
          </div>

          <div className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-2.5">
              <h3 className="text-xl font-semibold text-slate-900">
                03. 360° Virtual Room Tours
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Inspect room layout, lighting, and shared study halls via
                interactive 360° panoramic room tours whenever owners attach
                360° imagery.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openTour('sample-pg-101')}
              className="mt-6 text-sm font-semibold text-teal-800 hover:text-teal-900 text-left cursor-pointer"
            >
              Launch Sample 360° Tour →
            </button>
          </div>

          <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-2.5">
            <h3 className="text-xl font-semibold text-slate-900">
              04. Location Intelligence
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Interactive OpenStreetMap views measure straight-line campus
              distance and map nearby transit, medical clinics, and daily needs.
            </p>
          </div>

          <div className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-2.5">
              <h3 className="text-xl font-semibold text-slate-900">
                05. Consent-First Move-In Documentation
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Save timestamped room condition photos, agreed rent, and deposit
                terms—shareable with parents via a read-only link on consent.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'move-in' })}
              className="mt-6 text-sm font-semibold text-teal-800 hover:text-teal-900 text-left cursor-pointer"
            >
              Open Move-In Log →
            </button>
          </div>
        </div>
      </section>

      {/* Featured Sample Properties */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Featured Sample Accommodations
            </h2>
            <p className="text-sm text-slate-600">
              Clearly labelled demonstration listings showing cost confidence
              labels, distance calculations, and 360° room previews.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'explore' })}
            className="text-sm font-semibold text-teal-800 hover:text-teal-900 whitespace-nowrap cursor-pointer"
          >
            View all listings →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map((prop) => (
            <PropertyCard key={prop.propertyId} property={prop} />
          ))}
        </div>
      </section>

      {/* How It Works & Research Context */}
      <section className="bg-[#14090e] border-y border-slate-200 py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-[-0.02em]">
                From first search to move-in day
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                A structured five-step workflow designed for outstation students,
                parents, and independent PG owners.
              </p>
            </div>
            <div className="text-xs text-slate-500 max-w-sm leading-relaxed">
              Context from AISHE 2023–24 (cited in the RentDirect project brief):
              4.50 crore students enrolled in higher education across India,
              driving substantial demand for transparent private housing.
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {[
              {
                step: '01. Search',
                desc: 'Filter by campus, locality, budget ceiling, meal options, and room occupancy.',
              },
              {
                step: '02. Explore',
                desc: 'Inspect cost confidence tags, 360° room panoramas, and OpenStreetMap distance.',
              },
              {
                step: '03. Compare',
                desc: 'Score 2–4 properties side by side with customizable decision weights.',
              },
              {
                step: '04. Connect',
                desc: 'Sign in to access owner contact details and review house rules upfront.',
              },
              {
                step: '05. Document',
                desc: 'Record move-in room condition photos, agreed rent, and share with parents.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="border border-slate-200 rounded-2xl p-5 bg-[#1c0d13] space-y-2"
              >
                <h3 className="text-base font-semibold text-slate-900">
                  {item.step}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Illustrative Sample Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-1.5 mb-8">
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-[-0.02em]">
            Illustrative Sample Scenarios
          </h2>
          <p className="text-sm text-slate-600">
            Sample stories illustrating how students, parents, and independent
            owners use RentDirect (not verified customer reviews).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_TESTIMONIALS.map((item) => (
            <blockquote
              key={item.id}
              className="surface-card rounded-2xl p-6 flex flex-col justify-between space-y-4"
            >
              <p className="text-sm text-slate-700 leading-relaxed">
                &ldquo;{item.quote}&rdquo;
              </p>
              <footer className="pt-3 border-t border-slate-100">
                <div className="text-sm font-semibold text-slate-900">
                  {item.name}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {item.role} · {item.context}
                </div>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* Final Call-to-Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[radial-gradient(ellipse_at_top_right,_#7e1935_0%,_#451020_55%,_#180b10_100%)] text-[#fff6f8] rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border border-[#5e2239] shadow-[0_24px_56px_-24px_rgba(126,25,53,0.5)]">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em]">
              Ready to compare real housing costs near campus?
            </h2>
            <p className="text-sm sm:text-base text-[#fce3eb]">
              Start exploring sample PGs, test the smart rental budget
              calculator, or register as an owner to publish a transparent
              listing.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate({ name: 'explore' })}
              className="px-5 py-3 text-sm font-semibold text-[#170a0d] bg-teal-300 hover:bg-teal-200 rounded-xl transition-colors duration-200 cursor-pointer"
            >
              Browse PGs
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  name: 'auth',
                  mode: 'register',
                  defaultRole: 'owner',
                })
              }
              className="px-5 py-3 text-sm font-semibold text-[#fff6f8] bg-[#29101b] hover:bg-[#3d1727] border border-teal-300/35 rounded-xl transition-colors duration-200 cursor-pointer"
            >
              List Your Property
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
