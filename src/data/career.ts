export type Role = {
  company: string;
  title: string;
  period: string;
  points: string[];
  related?: { label: string; to: string }[];
};

// Source: Resume.pdf. Responsibilities are role-level, as written in the résumé.
export const ROLES: Role[] = [
  {
    company: 'Error Makes Clever (EMC)',
    title: 'Senior UI/UX Designer',
    period: 'Jun 2025 – Present',
    points: [
      'Lead design for EMC’s LMS, CRM and web apps: research, wireframes, high-fidelity UI and developer handoff.',
      'Built and own the design system and component library that keep every EMC product consistent.',
      'Took the EMC homepage and learner reviews page from Figma to live site with Claude.',
    ],
    related: [
      { label: 'EMC Learner Reviews', to: '/work/emc-learner-reviews' },
      { label: 'EMC Main Website', to: '/work/emc-main-website' },
    ],
  },
  {
    company: 'Changepond Technologies',
    title: 'UI/UX Designer',
    period: 'Jan 2022 – May 2025',
    points: [
      'Designed web and mobile apps for healthcare, e-commerce, enterprise and business clients.',
      'Wireframes, user flows, prototypes and high-fidelity UI with cross-functional teams, from concept to build.',
    ],
  },
  {
    company: 'Richken Media',
    title: 'UI/UX Designer',
    period: 'Oct – Dec 2021',
    points: [
      'Responsive websites and mobile app UI for clients across industries, handed off production-ready.',
    ],
  },
  {
    company: 'Five Two Supports Pvt. Ltd.',
    title: 'UI/UX Designer',
    period: 'Jan – Sep 2021',
    points: ['Websites, landing pages, brochures and digital marketing assets for business clients.'],
  },
];


