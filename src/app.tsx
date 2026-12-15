import { Suspense, lazy } from 'react';
import { siteContent } from './data/data';
import { useScrollReveal, useSignoffQuote } from './shared/hooks';
import { useAnchorScroll } from './shared/useAnchorScroll';
import { Header, Icon } from './shared/components';
import Hero from './widgets/Hero';
import { Story, Experience, FeaturedProject, Stack, Education, Contact } from './widgets/Sections';

// The pointer cursor is a pure enhancement: it renders nothing meaningful
// and needs no layout, so splitting it behind a dynamic import keeps the
// canvas code out of the critical bundle entirely.
const PointerGlow = lazy(() => import('./shared/PointerGlow'));

function App() {
  useScrollReveal();
  // Own every in-page jump so the destination is measured against the live
  // header and never lands short when content above it grows mid-scroll.
  useAnchorScroll();
  const quote = useSignoffQuote();

  return (
    <div className="page" id="top" tabIndex={-1}>
      <a className="skip-link" href="#main">{siteContent.accessibility.skipLink}</a>
      <div className="noise" aria-hidden="true" />
      <Suspense fallback={null}>
        <PointerGlow />
      </Suspense>
      <Header />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Story />
        <Experience />
        <FeaturedProject />
        <Stack />
        <Education />
        <Contact />
      </main>

      <div className="footer-signoff">
        <figure className="footer-quote">
          <blockquote>
            <span className="footer-quote-glyph" aria-hidden="true">“</span>
            {quote.text}
          </blockquote>
          <figcaption>— {quote.source}</figcaption>
        </figure>

        <footer className="site-footer">
          <a className="brand" href="#top" aria-label={`${siteContent.profile.name}, ${siteContent.accessibility.backToTop}`}><span className="brand-mark">{siteContent.profile.monogram[0]}<span>/</span>{siteContent.profile.monogram[1]}</span></a>
          <p>{siteContent.profile.name.toUpperCase()} · {siteContent.profile.location.toUpperCase()}</p>
          <div>
            <a href="#top" className="back-top">
              {siteContent.footer.backToTop}
              <Icon name="arrow" size={15} />
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
