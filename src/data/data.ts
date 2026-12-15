import { sitePageUrl } from '../site.config';
import type { SiteContent } from '../content';

/**
 * EDIT THIS FILE to update the portfolio — component editing is not needed.
 * Keep the property names, commas, and quotation marks intact.
 *
 * Text is rendered as text; HTML entered here will display literally.
 * `headingEmphasis`, `leadEmphasis`, and `accent` control emphasized lines.
 *
 * IMAGES: Replace a logo PNG in src/assets/ using its existing filename, or set:
 *   logo: new URL('../assets/your-image.png', import.meta.url).href
 * Relative paths and new URL are required. Vite checks and bundles these assets.
 * Use lowercase kebab-case asset filenames; rename references when renaming.
 * Replace src/assets/favicon.svg separately to change the browser icon.
 *
 * `icon`, `variant`, `current`, `intern`, and `logoInk` are display settings.
 * Keep at least one principle. `npm run check` catches structure errors, not
 * whether long copy fits the layout; review your visual changes as well.
 * Local Vite edits hot-reload. Publishing the generated dist/ directory is
 * a separate manual step; this repository has no deployment workflow.
 */
export const siteContent: SiteContent = {
  metadata: {
    title: 'Sarish R V — Product Solution Engineer',
    description:
      'Sarish R V is a Bengaluru-based Product Solution Engineer at Juspay, working on application development, incident troubleshooting, and reliable payment systems.',
    url: sitePageUrl,
    socialDescription:
      'Application development, incident troubleshooting, and reliable payment systems, with clarity as the goal.',
  },
  profile: {
    name: 'Sarish R V',
    role: 'Product Solution Engineer',
    location: 'Bengaluru',

    monogram: ['S', 'V'],
    country: 'IN',
  },
  links: {
    github: { url: 'https://github.com/rvsarish', label: 'GitHub', cardLabel: '@rvsarish' },
  },
  accessibility: {
    skipLink: 'Skip to content',
    home: 'home',
    backToTop: 'back to top',
    navigation: 'Main navigation',
    toggleNavigation: 'Toggle navigation',
    opensInNewTab: '(opens in new tab)',
    copied: 'COPIED TO CLIPBOARD',
    failed: 'COPY FAILED',
  },
  navigation: {
    items: [
      { id: 'story', label: 'Background' },
      { id: 'experience', label: 'Experience' },
      { id: 'work', label: 'Projects' },
      { id: 'stack', label: 'Stack' },
      { id: 'education', label: 'Education' },
    ],
    contact: 'Let’s connect',
  },
  hero: {
    eyebrow: 'PRODUCT SOLUTION ENGINEER · BENGALURU',
    heading: 'I build',
    headingEmphasis: 'clarity into',
    headingEmphasisBreak: 'systems.',
    introductionLead: 'I’m',
    introductionSuffix: ', a Product Solution Engineer at Juspay in Bengaluru, working in Business Reliability Engineering. I like the part of engineering where a vague symptom becomes a concrete explanation — and then a fix that holds.',
    primaryAction: 'See my experience',
    capabilities: ['APPLICATION DEVELOPMENT', 'SYSTEM INTEGRATION', 'PRODUCTION TROUBLESHOOTING'],
    scrollLabel: 'SCROLL TO DISCOVER',
    scrollAriaLabel: 'Scroll to my story',
    compass: {
      ariaLabel: 'How I work: four working principles. Use arrow keys to rotate the dial and Enter or Space to choose the next principle.',
      reducedMotionShellLabel: 'How I work: static principles dial. Use Enter or Space to choose the next principle.',
      canvasDescription: 'Four working principles on a scanning dial, with a needle highlighting the current step.',
      heading: 'HOW I WORK',
      code: 'SRV—01',
      control: 'NEXT PRINCIPLE',
      reducedMotionControl: 'NEXT PRINCIPLE',
      advanceAriaLabel: 'Show the next working principle',
      reducedMotionAriaLabel: 'Show the next working principle',
      status: '4 PRINCIPLES',
      announcementLead: 'Showing',
      announcementPositionSeparator: 'of',
    },
  },
  story: {
    index: '01',
    kicker: 'BACKGROUND',
    lead: 'I built apps before I started working on the',
    leadEmphasis: 'systems behind payments.',
    paragraphs: [
      'I’ve worked with React interfaces, Node.js services, databases, APIs, and cloud deployments. That hands-on background helps when an issue crosses layers: I can follow how an application is built while I examine how it behaves.',
      'At Juspay, I work in Business Reliability Engineering on payment orchestration, production issue analysis, technical troubleshooting, and reliability. I enjoy the part where a vague symptom starts to become a concrete explanation.',
    ],
    location: 'BASED IN BENGALURU, INDIA',
    portrait: {
      src: new URL('../assets/sarish-rv.webp', import.meta.url).href,
      alt: 'Sarish R V working at his laptop',
      caption: 'AT THE DESK · BENGALURU',
    },
  },
  experience: {
    index: '02',
    kicker: 'WORK EXPERIENCE',
    title: 'Work experience',
    description: 'Juspay is my full-time professional role. The other entries are internships and one learning program, all taken during my B.Tech (2021 — 2025).',
    currentBadge: 'CURRENT',
    internshipBadge: 'INTERNSHIP',
    earlierRolesLabel: 'Earlier roles',
    earlierRolesPeriod: '2023 — 2024',
    roles: [
      {
        company: 'Juspay',
        role: 'Product Solution Engineer',
        period: 'JAN 2025 — PRESENT',
        description: 'Joined as a Product Solution Engineer Intern (Jan — Jun 2025) and moved into the full-time role in July 2025. Working in Business Reliability Engineering across payment orchestration, production incident analysis, technical troubleshooting, and payment-system reliability.',
        current: true,
        logo: new URL('../assets/juspay.png', import.meta.url).href,
      },
      {
        company: 'Ticket Buddy',
        role: 'Full-stack Developer Intern',
        period: 'OCT 2024 — JAN 2025',
        description: 'Developed and maintained MERN applications, contributed to backend services and UI improvements, and worked with AWS and GCP.',
        intern: true,
        logo: new URL('../assets/ticket-buddy.png', import.meta.url).href,
        logoInk: 'light',
      },
    ],
    earlierRoles: [
      {
        period: 'JUN — JUL 2024 · INTERNSHIP',
        company: 'Tecnonauts Technology Services',
        logo: new URL('../assets/tecnonauts.png', import.meta.url).href,
        description: 'Responsive React interfaces, backend API integrations, and Azure deployments with Node.js and PostgreSQL.',
      },
      {
        period: 'FEB — MAR 2024 · INTERNSHIP',
        company: 'Shocals Enterprises',
        logo: new URL('../assets/shocals.png', import.meta.url).href,
        description: 'Angular and Ionic applications, JWT authentication, and PostgreSQL.',
      },
      {
        period: '2023 — 2024 · LEARNING',
        company: 'PwC',
        logo: new URL('../assets/pwc.png', import.meta.url).href,
        description: 'Cloud & Digital Launchpad — a cloud and digital learning program alongside my degree. Afterward, I reached the final round of PwC’s selection process; two candidates were selected.',
      },
    ],
  },
  projects: {
    index: '03',
    kicker: 'PROJECTS',
    title: 'Things I’ve built, and how I built them.',
    description: 'Hand-crafted interfaces and systems — built from scratch, instruments-first, accessible by default.',
    featuredLabel: 'FEATURED PROJECT / OPEN SOURCE',
    defaultLinkLabel: 'View project',
    deploymentLabel: 'GITHUB ACTIONS + GITHUB PAGES',
    noteTag: 'PROJECT',
    entries: [
      {
        title: 'The code behind',
        accent: 'this site.',
        description: 'I designed and built this portfolio with React, TypeScript, and hand-rolled Canvas 2D effects — including the precision pointer cursor and scroll-reveal motion — with accessibility built in from the start: keyboard navigation, reduced-motion support, and static fallbacks. The public repository contains the complete implementation and deployment workflow.',
        stack: ['React', 'TypeScript', 'CSS'],
        href: 'https://github.com/rvsarish/sarishrv',
        linkLabel: 'View source code',
        variant: 'featured',
      },
      {
        title: 'The profile behind',
        accent: 'the work.',
        description: 'My GitHub profile README doubles as a compact reference on payment systems: a hand-authored, animated SVG of the card-payment lifecycle — authorization, capture, clearing, and settlement — alongside how I approach production reliability, incident analysis, and root-cause thinking.',
        stack: ['SVG', 'Markdown'],
        href: 'https://github.com/rvsarish/rvsarish',
        linkLabel: 'View on GitHub',
        variant: 'note',
      },
    ],
  },
  githubCard: {
    heading: 'More on',
    headingEmphasis: 'GitHub.',
    description: 'Experiments, notes, and whatever comes next live in the open.',
  },
  skills: {
    index: '04',
    kicker: 'TECHNOLOGIES & TOOLS',
    title: 'Technologies I’ve worked with',
    description: 'The application, systems, and problem-solving tools I’ve used across work and projects.',
    groups: [
      {
        title: 'Application engineering',
        icon: 'code',
        groups: [
          ['Frontend', 'JavaScript · HTML · CSS · React · Angular · Ionic · Styled Components'],
          ['Backend', 'Node.js · Express.js · REST APIs · JWT'],
          ['Data', 'Python · BigQuery · PostgreSQL · MongoDB · MySQL'],
          ['Cloud & tools', 'AWS · Azure · GCP · Vercel · Git · GitHub · Postman'],
        ],
      },
      {
        title: 'Systems engineering',
        icon: 'network',
        groups: [
          ['Domain', 'Payment orchestration · Payment infrastructure · Fintech systems'],
          ['Practice', 'Production incident analysis · Transaction analysis · Troubleshooting · Reliability practices'],
          ['Foundations', 'Data structures · Algorithms · Problem-solving'],
        ],
      },
    ],
  },
  education: {
    index: '05',
    kicker: 'EDUCATION & CREDENTIALS',
    title: 'Education',
    description: 'The degree, the research, and the certifications behind the practice.',
    foundationLabel: 'THE FOUNDATION',
    degreeMark: ['IT', '’25'],
    degree: 'B.Tech, Information Technology',
    institution: 'St. Joseph’s College of Engineering',
    period: '2021 — 2025 · CGPA 8.08',
    highlights: [
      { label: 'PUBLISHED RESEARCH', title: 'Enhanced E-Waste Classification Through Masked Generative Transformers', description: 'Co-authored and presented at a Scopus-indexed international conference, 2025.' },
      { label: 'ACADEMIC STANDING', title: 'NPTEL Top 5% — Google Cloud Computing Foundations', description: 'Ranked among the top performers nationally in NPTEL’s certification examination.' },
    ],
    certificationsLabel: 'CERTIFICATIONS',
    certifications: [
      { abbreviation: 'GH', name: 'GitHub Foundations' },
      { abbreviation: 'AZ', name: 'Microsoft Azure Fundamentals' },
      { abbreviation: 'IBM', name: 'Full Stack Software Developer' },
      { abbreviation: 'GCP', name: 'Google Cloud Computing Foundations · NPTEL Top 5%' },
      { abbreviation: 'CI', name: 'Cisco Networking Basics' },
    ],
  },
  contact: {
    kicker: 'EMAIL · PHONE · LINKEDIN — PICK WHAT WORKS FOR YOU',
    heading: 'Let’s',
    headingEmphasis: 'connect.',
    // No href means copy the value; href makes the card open a link.
    methods: [
      { icon: 'mail', label: 'EMAIL · CLICK TO COPY', value: 'sarishvr@gmail.com' },
      { icon: 'phone', label: 'PHONE · CLICK TO COPY', value: '+91 84380 89760' },
      { icon: 'linkedin', label: 'LINKEDIN', value: 'in/sarishrv', href: 'https://www.linkedin.com/in/sarishrv/' },
      { icon: 'github', label: 'GITHUB', value: 'github.com/rvsarish', href: 'https://github.com/rvsarish' },
      { icon: 'leetcode', label: 'LEETCODE', value: '652 problems solved', href: 'https://leetcode.com/u/sarishrv/' },
    ],
  },
  footer: {
    backToTop: 'BACK TO TOP',
    quotes: [
      {
        text: 'Simplicity is prerequisite for reliability.',
        source: 'Edsger W. Dijkstra',
      },
      {
        text: 'Debugging is twice as hard as writing the code in the first place.',
        source: 'Brian Kernighan',
      },
      {
        text: 'Talk is cheap. Show me the code.',
        source: 'Linus Torvalds',
      },
      {
        text: 'Premature optimization is the root of all evil.',
        source: 'Donald Knuth',
      },
      {
        text: 'Programs must be written for people to read, and only incidentally for machines to execute.',
        source: 'Harold Abelson',
      },
      {
        text: 'Make it work, make it right, make it fast.',
        source: 'Kent Beck',
      },
      {
        text: 'There are only two hard things in Computer Science: cache invalidation and naming things.',
        source: 'Phil Karlton',
      },
      {
        text: 'The most dangerous phrase in the language is, we have always done it this way.',
        source: 'Grace Hopper',
      },
      {
        text: 'A language that does not affect the way you think about programming is not worth knowing.',
        source: 'Alan Perlis',
      },
      {
        text: 'Mathematics is the art of giving the same name to different things.',
        source: 'Henri Poincaré',
      },
      {
        text: 'The purpose of computing is insight, not numbers.',
        source: 'Richard Hamming',
      },
      {
        text: 'Everything should be made as simple as possible, but not simpler.',
        source: 'Albert Einstein',
      },
      {
        text: 'All models are wrong, but some are useful.',
        source: 'George Box',
      },
    ],
  },
  principles: [
    { label: 'Understand', kicker: 'READ THE SYSTEM FIRST' },
    { label: 'Question', kicker: 'FIND THE REAL PROBLEM' },
    { label: 'Build', kicker: 'SHIP THE SMALLEST FIX' },
    { label: 'Verify', kicker: 'PROVE IT HOLDS' },
  ],
};
