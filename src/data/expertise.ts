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
    name: 'Product design',
    summary:
      'Dashboards, workflows and multi-step tools for finance, retail, learning and HR — structured so people can find the one record or the one step they need.',
    skills: ['Figma', 'Axure', 'User flows', 'Wireframes', 'Prototypes', 'Information architecture'],
    projects: [
      'investment-advisor-workspace',
      'retail-promotion-builder',
      'course-management-analytics',
      'employee-self-service',
      'engagement-letter-workspace',
      'quest-stock-research',
    ],
  },
  {
    name: 'Design systems',
    summary:
      'I established and own the design system and reusable component library that keep Error Makes Clever’s LMS, CRM and web applications consistent.',
    skills: ['Design system', 'Component library', 'High-fidelity UI', 'Developer handoff'],
    projects: ['emc-main-website', 'emc-learner-reviews', 'course-management-analytics'],
  },
  {
    name: 'UX research',
    summary: 'Research, workshops and reviews that turn what is wrong with a flow into a short list a team can act on.',
    skills: ['UX research', 'Miro', 'Notion', 'Interaction design'],
    projects: ['hiscox-ux-analysis', 'emc-earlier-landing-review'],
  },
  {
    name: 'Web design',
    summary:
      'Responsive websites and landing pages for products, courses, restaurants and stores — designed to make the next step on each page obvious.',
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
  {
    name: 'AI-assisted builds',
    summary:
      'Designed in Figma, then built with Claude: the EMC learner reviews page and the EMC main website went live this way.',
    skills: ['Claude', 'ChatGPT', 'Gemini', 'Slack'],
    projects: ['emc-learner-reviews', 'emc-main-website'],
  },
];

export const ALL_SKILLS = [...new Set(PRACTICES.flatMap((p) => p.skills))];
