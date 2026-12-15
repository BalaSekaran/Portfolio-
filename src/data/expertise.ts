// What Bala does, grouped the way the expertise hall shows it. Skills and
// tools come from the résumé and the About page; projects from projects.ts.

export type Practice = {
  name: string;
  summary: string;
  skills: string[];
  projects: string[];
};

export const PRACTICES: Practice[] = [
  {
    name: 'AI-assisted design',
    summary:
      'Figma to live site with Claude: the EMC homepage and learner reviews page shipped this way. ChatGPT and Gemini speed up research and ideation.',
    skills: ['Claude', 'ChatGPT', 'Gemini', 'Design to code'],
    projects: ['emc-main-website', 'emc-learner-reviews'],
  },
  {
    name: 'Product design',
    summary: 'Dashboards, workflows and multi-step tools for finance, retail, learning and HR, built so people find the record or step they need.',
    skills: ['Figma', 'Axure', 'User flows', 'Wireframes', 'Prototypes', 'Information architecture'],
    projects: [
      'employee-self-service',
      'course-management-analytics',
      'investment-advisor-workspace',
      'retail-promotion-builder',
      'engagement-letter-workspace',
      'quest-stock-research',
    ],
  },
  {
    name: 'Design systems',
    summary: 'I built and own the design system and component library behind Error Makes Clever’s LMS, CRM and web apps.',
    skills: ['Design system', 'Component library', 'High-fidelity UI', 'Developer handoff'],
    projects: ['emc-main-website', 'emc-learner-reviews', 'course-management-analytics'],
  },
  {
    name: 'UX research',
    summary: 'Research, workshops and reviews that turn a broken flow into a short list a team can act on.',
    skills: ['UX research', 'Miro', 'Notion', 'Slack', 'Interaction design'],
    projects: ['hiscox-ux-analysis', 'emc-earlier-landing-review'],
  },
  {
    name: 'Web design',
    summary: 'Responsive websites and landing pages for products, courses, restaurants and stores, each with an obvious next step.',
    skills: ['Responsive web', 'Landing pages', 'E-commerce', 'Photoshop', 'Illustrator'],
    projects: [
      'emc-main-website',
      'saree-storefront',
      'lecture-head-waitlist',
      'agnel-john-landing',
      'stupidpreneur-motion-concept',
      'changepond-team-page',
      'thanima-kitchen',
    ],
  },
];

export const ALL_SKILLS = [...new Set(PRACTICES.flatMap((p) => p.skills))];
