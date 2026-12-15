export type IconName = 'arrow' | 'chevron' | 'code' | 'network' | 'map' | 'github' | 'linkedin' | 'mail' | 'phone' | 'leetcode';
type ContactIconName = 'mail' | 'phone' | 'linkedin' | 'github' | 'leetcode';

export interface Experience {
  company: string;
  role: string;
  period: string;
  description: string;
  current?: boolean;
  intern?: boolean;
  logo?: string;
  logoInk?: 'light' | 'dark';
}

export interface EarlierRole {
  period: string;
  company: string;
  logo: string;
  description: string;
}

export interface SkillGroup {
  title: string;
  icon: IconName;
  groups: [string, string][];
}

export interface WorkingPrinciple { label: string; kicker: string; }
export interface FooterQuote { text: string; source: string; }
export interface Project {
  title: string;
  accent: string;
  description: string;
  stack: string[];
  href?: string;
  linkLabel?: string;
  variant?: 'featured' | 'note';
}

interface SectionHeading {
  index: string;
  kicker: string;
  title: string;
  description: string;
}

interface ContactMethod {
  icon: ContactIconName;
  label: string;
  value: string;
  href?: string;
}

export interface SiteContent {
  metadata: { title: string; description: string; url: string; socialDescription: string };
  profile: { name: string; role: string; location: string; monogram: [string, string]; country?: string };
  links: { github: { url: string; label: string; cardLabel: string } };
  accessibility: {
    skipLink: string;
    home: string;
    backToTop: string;
    navigation: string;
    toggleNavigation: string;
    opensInNewTab: string;
    copied: string;
    failed: string;
  };
  navigation: {
    items: { id: string; label: string }[];
    contact: string;
  };
  hero: {
    heading: string;
    headingEmphasis: string;
    headingEmphasisBreak: string;
    introductionLead: string;
    introductionSuffix: string;
    primaryAction: string;
    capabilities: string[];
    scrollLabel: string;
    scrollAriaLabel: string;
    eyebrow: string;
    compass: {
      ariaLabel: string;
      reducedMotionShellLabel: string;
      canvasDescription: string;
      heading: string;
      code: string;
      control: string;
      reducedMotionControl: string;
      advanceAriaLabel: string;
      reducedMotionAriaLabel: string;
      status: string;
      announcementLead: string;
      announcementPositionSeparator: string;
    };
  };
  story: {
    index: string;
    kicker: string;
    lead: string;
    leadEmphasis: string;
    paragraphs: string[];
    location: string;
    portrait: { src: string; alt: string; caption: string };
  };
  experience: SectionHeading & {
    currentBadge: string;
    internshipBadge: string;
    earlierRolesLabel: string;
    earlierRolesPeriod: string;
    roles: Experience[];
    earlierRoles: EarlierRole[];
  };
  projects: SectionHeading & {
    featuredLabel: string;
    defaultLinkLabel: string;
    deploymentLabel: string;
    noteTag: string;
    entries: Project[];
  };
  githubCard: { heading: string; headingEmphasis: string; description: string };
  skills: SectionHeading & { groups: SkillGroup[] };
  education: SectionHeading & {
    foundationLabel: string;
    degreeMark: [string, string];
    degree: string;
    institution: string;
    period: string;
    highlights: { label: string; title: string; description: string }[];
    certificationsLabel: string;
    certifications: { abbreviation: string; name: string }[];
  };
  contact: {
    kicker: string;
    heading: string;
    headingEmphasis: string;
    methods: ContactMethod[];
  };
  footer: { backToTop: string; quotes: [FooterQuote, ...FooterQuote[]] };
  principles: [WorkingPrinciple, ...WorkingPrinciple[]];
}
