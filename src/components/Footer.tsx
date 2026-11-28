import { useApp } from '../context/AppContext.tsx';

export function Footer() {
  const { navigate } = useApp();

  return (
    <footer className="bg-[radial-gradient(ellipse_at_top_left,_#3b0e1b_0%,_#12070b_58%,_#090406_100%)] text-[#d8bec8] border-t border-[#331924] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-3">
            <span className="font-display text-xl font-semibold text-[#fff6f8] tracking-[-0.02em]">
              RentDirect
            </span>
            <p className="text-sm text-[#d8bec8] max-w-md leading-relaxed">
              A smart student housing decision platform evolved from Team
              Trinity&apos;s RentDirect project (Voyager Coding Club, KCC ITM).
              Built to make accommodation costs, listing completeness, location
              context, and move-in records transparent before you sign.
            </p>
            <p className="text-xs text-[#a48490] max-w-md leading-relaxed">
              Demo notice: Sample listings, illustrative testimonials, and
              sample nearby POIs are clearly labelled for product demonstration.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-white">Platform</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'explore' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Explore PGs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'match' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Student Match Engine
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'compare' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Compare Properties
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'calculator' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Smart Cost Calculator
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'move-in' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Move-In Documentation
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-white">Project &amp; Governance</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'how-it-works' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'about' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  About RentDirect
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    navigate({
                      name: 'auth',
                      mode: 'register',
                      defaultRole: 'owner',
                    })
                  }
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  List Your Property
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'auth', mode: 'admin' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Admin Review Portal
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#331924] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#a48490]">
          <span>
            RentDirect · Team Trinity (Richa Singh, Tanish Vashisht, Abhinav S. Nair, Suhan)
          </span>
          <span>
            Decision-support housing prototype · Illustrative sample data separated from user records
          </span>
        </div>
      </div>
    </footer>
  );
}
