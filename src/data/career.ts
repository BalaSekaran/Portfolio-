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
      'Lead design for EMC’s LMS, CRM and web applications, from UX research and wireframes to high-fidelity UI and developer handoff.',
      'Established and own the design system and reusable component library that keep EMC’s products and platforms consistent.',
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
      'Designed web and mobile apps across healthcare, e-commerce, enterprise and business domains.',
      'Produced wireframes, user flows, interactive prototypes and high-fidelity designs with cross-functional teams, from concept through implementation.',
    ],
  },
  {
    company: 'Richken Media',
    title: 'UI/UX Designer',
    period: 'Oct – Dec 2021',
    points: [
      'Designed responsive websites and mobile app interfaces for clients across several industries, and handed off production-ready designs to developers.',
    ],
  },
  {
    company: 'Five Two Supports Pvt. Ltd.',
    title: 'UI/UX Designer',
    period: 'Jan – Sep 2021',
    points: ['Designed websites, landing pages, brochures and digital marketing assets for business clients.'],
  },
];


