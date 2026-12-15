import {
  useEffect,
  useRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { siteContent } from '../data/data';
import { Icon, ExternalLink, CopyCard, TiltCard } from '../shared/components';
import { PrincipleStage } from './PrincipleStage';

const {
  accessibility,
  story,
  experience,
  projects,
  githubCard,
  skills,
  education,
  contact,
} = siteContent;

// ---------------------------------------------------------------------------
// Story — background narrative section
// ---------------------------------------------------------------------------

export function Story() {
  return (
    <section className="story section" id="story">
      <div className="section-index" data-reveal><span>{story.index}</span> {story.kicker}</div>
      <div className="story-content" data-reveal>
        <PrincipleStage />
        <p className="story-lead">
          {story.lead} <em>{story.leadEmphasis}</em>
        </p>
        <div className="story-detail">
          {story.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <div className="location-line"><Icon name="map" size={17} />{` ${story.location}`}</div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Experience — work timeline
// ---------------------------------------------------------------------------

// The cards carry a very low-alpha warm glow that follows the pointer. It is
// decorative, so it is skipped entirely for coarse pointers and reduced motion.
// Moves are coalesced into one animation frame, like TiltCard.
function useCardSpotlight() {
  const frame = useRef(0);
  const pending = useRef<{ x: number; y: number; card: HTMLElement } | null>(null);
  const enabled = useRef(false);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => { enabled.current = !motion.matches && fine.matches; };
    update();
    motion.addEventListener('change', update);
    fine.addEventListener('change', update);
    return () => {
      motion.removeEventListener('change', update);
      fine.removeEventListener('change', update);
      if (frame.current) window.cancelAnimationFrame(frame.current);
    };
  }, []);

  return (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!enabled.current || event.pointerType === 'touch') return;
    const card = (event.target as Element | null)?.closest<HTMLElement>('.experience-card');
    if (!card) return;

    pending.current = { x: event.clientX, y: event.clientY, card };
    if (frame.current) return;

    frame.current = window.requestAnimationFrame(() => {
      frame.current = 0;
      const point = pending.current;
      if (!point || !enabled.current) return;
      const rect = point.card.getBoundingClientRect();
      point.card.style.setProperty('--glow-x', `${((point.x - rect.left) / Math.max(rect.width, 1)) * 100}%`);
      point.card.style.setProperty('--glow-y', `${((point.y - rect.top) / Math.max(rect.height, 1)) * 100}%`);
    });
  };
}

export function Experience() {
  const trackSpotlight = useCardSpotlight();
  const trajectoryNodes = experience.roles.length + experience.earlierRoles.length;
  const trajectoryStart = experience.earlierRolesPeriod.split('—')[0].trim();

  return (
    <section className="experience section" id="experience">
      <div className="section-index" data-reveal><span>{experience.index}</span> {experience.kicker}</div>
      <div className="experience-intro" data-reveal>
        <h2>{experience.title}</h2>
        <p>{experience.description}</p>
        <div className="experience-spark" aria-hidden="true">
          <span className="experience-spark-year">{trajectoryStart}</span>
          <span className="experience-spark-track">
            {Array.from({ length: trajectoryNodes }, (_, node) => (
              <span
                key={node}
                className={`experience-spark-node${node === trajectoryNodes - 1 ? ' is-live' : ''}`}
                style={{ '--spark-index': node } as CSSProperties}
              />
            ))}
          </span>
          <span className="experience-spark-year">Present</span>
        </div>
      </div>
      <div className="experience-list" onPointerMove={trackSpotlight}>
        {experience.roles.map((item, index) => (
          <article
            className="experience-card"
            key={item.company}
            data-reveal
            style={{ '--reveal-index': index } as CSSProperties}
          >
            <div className="experience-card-head">
              <span className="experience-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="timeline-period">{item.period}</span>
              {item.current && <span className="current-badge">{experience.currentBadge}</span>}
              {item.intern && <span className="intern-badge">{experience.internshipBadge}</span>}
            </div>
            <div className="timeline-content">
              <div className="timeline-title">
                {item.logo && (
                  <img
                    className={`company-logo${item.logoInk === 'light' ? ' company-logo--dark' : ''}`}
                    src={item.logo}
                    alt=""
                  />
                )}
                <div>
                  <h3>{item.company}</h3>
                  <p>{item.role}</p>
                </div>
              </div>
              <p className="timeline-description">{item.description}</p>
            </div>
          </article>
        ))}
        {/* Native disclosure: only the reader opens or closes it. */}
        <details
          className="earlier"
          data-reveal
          style={{ '--reveal-index': experience.roles.length } as CSSProperties}
        >
          <summary><span><b>+</b> {experience.earlierRolesLabel}</span><small>{experience.earlierRolesPeriod}</small><Icon name="chevron" size={20} /></summary>
          <div className="earlier-content">
            {experience.earlierRoles.map((role) => (
              <article key={role.company}>
                <span>{role.period}</span>
                <div><h4><img className="company-logo" src={role.logo} alt="" />{role.company}</h4><p>{role.description}</p></div>
              </article>
            ))}
          </div>
        </details>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Projects and skills
// ---------------------------------------------------------------------------

export function FeaturedProject() {
  return (
    <section className="work section" id="work">
      <div className="section-index" data-reveal><span>{projects.index}</span> {projects.kicker}</div>
      <div className="work-intro" data-reveal>
        <h2>{projects.title}</h2>
        <p>{projects.description}</p>
      </div>

      <div className="project-grid">
        {projects.entries.map((project, index) => (
          <TiltCard
            className={`project-card${index === 0 ? ' project-card--featured' : ''}`}
            key={project.title}
            data-reveal
            style={{ transitionDelay: `${index * 100}ms` }}
          >
            <article className="project-card-content">
              <div className="project-card-head">
                <span className="project-card-number">{String(index + 1).padStart(2, '0')}</span>
                <span className="project-card-tag">
                  {index === 0 ? projects.featuredLabel : projects.noteTag}
                </span>
              </div>
              <h3>{project.title} <em>{project.accent}</em></h3>
              <p>{project.description}</p>
              <ul className="project-stack" aria-label="Technologies">
                {project.stack.map((tech) => <li key={tech}>{tech}</li>)}
              </ul>
              {project.href && (
                <ExternalLink
                  href={project.href}
                  className="text-link project-card-link"
                  icon={index === 0 ? 'github' : 'arrow'}
                >
                  {project.linkLabel ?? projects.defaultLinkLabel}
                </ExternalLink>
              )}
            </article>
          </TiltCard>
        ))}
      </div>

      <a
        className="work-github-strip"
        href={siteContent.links.github.url}
        target="_blank"
        rel="noreferrer"
        data-reveal
      >
        <span className="work-github-strip-icon"><Icon name="github" size={22} /></span>
        <span className="work-github-strip-body">
          <h3>{githubCard.heading} <em>{githubCard.headingEmphasis}</em></h3>
          <p>{githubCard.description}</p>
        </span>
        <span className="text-link work-github-strip-link">
          {siteContent.links.github.cardLabel} <Icon name="arrow" size={16} />
        </span>
      </a>
    </section>
  );
}

export function Stack() {
  return (
    <section className="stack section" id="stack">
      <div className="section-index" data-reveal><span>{skills.index}</span> {skills.kicker}</div>
      <div className="stack-intro" data-reveal>
        <h2>{skills.title}</h2>
        <p>{skills.description}</p>
      </div>
      <div className="stack-grid">
        {skills.groups.map((group, index) => (
          <TiltCard className="stack-card" key={group.title}>
            <article className="stack-card-content" data-reveal style={{ transitionDelay: `${index * 100}ms` }}>
              <div className="stack-card-heading">
                <span><Icon name={group.icon} size={23} /></span>
                <h3>{group.title}</h3>
                <small>{String(index + 1).padStart(2, '0')}</small>
              </div>
              <dl className="skill-list">
                {group.groups.map(([label, list]) => (
                  <div className="skill-row" key={label}>
                    <dt>{label}</dt>
                    <dd>
                      <ul className="skill-tags">
                        {list.split(' · ').map((skill) => <li key={skill}>{skill}</li>)}
                      </ul>
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          </TiltCard>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Education, certifications, and contact
// ---------------------------------------------------------------------------

export function Education() {
  return (
    <section className="education section" id="education">
      <div className="section-heading" data-reveal>
        <div className="section-index"><span>{education.index}</span> {education.kicker}</div>
        <h2>{education.title}</h2>
        <p>{education.description}</p>
      </div>
      <div className="education-grid">
        <article className="education-card" data-reveal>
          <div className="education-card-top">
            <span className="mono-label">{education.foundationLabel}</span>
            <span className="education-monogram">{education.degreeMark[0]}<span>{education.degreeMark[1]}</span></span>
          </div>
          <div className="education-card-body">
            <h3>{education.degree}</h3>
            <dl className="education-meta">
              <div><dt>Institution</dt><dd>{education.institution}</dd></div>
              <div><dt>Record</dt><dd className="education-period">{education.period}</dd></div>
            </dl>
          </div>
        </article>
        <div className="education-highlights">
          {education.highlights.map((highlight, index) => (
            <article className="education-highlight" key={highlight.title} data-reveal>
              <div className="education-highlight-head">
                <span className="education-highlight-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="mono-label">{highlight.label}</span>
              </div>
              <h4>{highlight.title}</h4>
              <p>{highlight.description}</p>
            </article>
          ))}
        </div>
      </div>
      <div className="certification-strip" data-reveal>
        <div className="certification-strip-label">
          <span className="mono-label">{education.certificationsLabel}</span>
          <span className="certification-count">{String(education.certifications.length).padStart(2, '0')}</span>
        </div>
        <ul className="certification-list">
          {education.certifications.map((certification) => (
            <li key={certification.name}>
              <i>{certification.abbreviation}</i>
              <span>{certification.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Contact() {
  return (
    <section className="contact section" id="contact">
      <div className="contact-kicker" data-reveal><span className="status-dot" /> {contact.kicker}</div>
      <h2 data-reveal>{contact.heading} <em>{contact.headingEmphasis}</em></h2>
      <div className="contact-grid" data-reveal>
        {contact.methods.map((method) => 'href' in method ? (
          <a className="contact-card" href={method.href} target="_blank" rel="noopener noreferrer" key={method.href}>
            <span className="contact-icon"><Icon name={method.icon} size={19} /></span>
            <div><small>{method.label}</small><p>{method.value}</p></div>
            <span className="sr-only">{accessibility.opensInNewTab}</span>
          </a>
        ) : (
          <CopyCard icon={method.icon} label={method.label} value={method.value} key={method.value} />
        ))}
      </div>
    </section>
  );
}
