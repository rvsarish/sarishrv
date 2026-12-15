import { siteContent } from '../data/data';
import { Icon, ExternalLink } from '../shared/components';

/**
 * First screen: the introduction on the left, the portrait on the right.
 * The working-principles dial lives in the Background section instead, so
 * the first screen stays focused on who Sarish is.
 */
export function Hero() {
  return (
    <section className="hero" aria-label="Introduction">
      <div className="hero-ambient ambient-one" />
      <div className="hero-ambient ambient-two" />
      <div className="hero-copy" data-reveal>
        <div className="eyebrow"><span className="status-dot" /> {siteContent.hero.eyebrow}</div>
        <h1>{siteContent.hero.heading}{' '}<br /><em>{siteContent.hero.headingEmphasis}{' '}<br />{siteContent.hero.headingEmphasisBreak}</em></h1>
        <p className="hero-description">
          {siteContent.hero.introductionLead} <strong>{siteContent.profile.name}</strong>{siteContent.hero.introductionSuffix}
        </p>
        <div className="hero-actions">
          <a className="button button-primary" href="#experience">
            {siteContent.hero.primaryAction} <Icon name="arrow" size={18} />
          </a>
          <ExternalLink className="text-link" href={siteContent.links.github.url} icon="github">
            {siteContent.links.github.label}
          </ExternalLink>
        </div>
      </div>

      <figure className="hero-portrait" data-reveal>
        <div className="hero-portrait-frame">
          <img
            src={siteContent.story.portrait.src}
            alt={siteContent.story.portrait.alt}
            width="720"
            height="960"
            fetchPriority="high"
            decoding="async"
          />
        </div>
        <figcaption>
          <span className="hero-portrait-caption">{siteContent.story.portrait.caption}</span>
          <span className="hero-portrait-rule" aria-hidden="true" />
        </figcaption>
      </figure>

      <div className="hero-bottom" data-reveal>
        {siteContent.hero.capabilities.map((capability, index) => (
          <span key={capability}>{index > 0 && <i />}{capability}</span>
        ))}
        <a href="#story" aria-label={siteContent.hero.scrollAriaLabel}>{siteContent.hero.scrollLabel} <span>↓</span></a>
      </div>
    </section>
  );
}

export default Hero;
