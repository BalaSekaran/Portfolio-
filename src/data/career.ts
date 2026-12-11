export type Role = {
  company: string;
  title: string;
  period: string;
  start: string; // ISO month, for <time>
  end?: string;
  points: string[];
  related?: { label: string; to: string }[];
};

// Source: Resume.pdf. Responsibilities are role-level, as written in the résumé.
export const ROLES: Role[] = [
  {
    company: 'Error Makes Clever (EMC)',
    title: 'Senior UI/UX Designer',
    period: 'Jun 2025 – Present',
    start: '2025-06',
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
    start: '2022-01',
    end: '2025-05',
    points: [
      'Designed web and mobile apps across healthcare, e-commerce, enterprise and business domains.',
      'Produced wireframes, user flows, interactive prototypes and high-fidelity designs with cross-functional teams, from concept through implementation.',
    ],
  },
  {
    company: 'Richken Media',
    title: 'UI/UX Designer',
    period: 'Oct – Dec 2021',
    start: '2021-10',
    end: '2021-12',
    points: [
      'Designed responsive websites and mobile app interfaces for clients across several industries, and handed off production-ready designs to developers.',
    ],
  },
  {
    company: 'Five Two Supports Pvt. Ltd.',
    title: 'UI/UX Designer',
    period: 'Jan – Sep 2021',
    start: '2021-01',
    end: '2021-09',
    points: ['Designed websites, landing pages, brochures and digital marketing assets for business clients.'],
  },
];

// Source: Resume.pdf, "Projects & Domain Experience".
export const DOMAINS: { name: string; items: string[] }[] = [
  { name: 'SaaS & enterprise', items: ['LectureHead LMS', 'EMC CRM', 'ESS Portal', 'Qualified Testing Tool (QTT)', 'ICE Website Testing Platform'] },
  { name: 'Education & learning', items: ['HR Learners Hub', 'EMC Course Platform', 'LMS Course Module', 'Student Assessment & Certification Platform'] },
  { name: 'Healthcare & wellness', items: ['Physiolaxy', 'Healthcare Documentation Platform'] },
  { name: 'E-commerce & retail', items: ['Zoomall', 'Dufry A&P', 'KS Chennadurai & Co.'] },
  { name: 'Corporate & business', items: ['TT Group Global', 'Nxtspire Technology', 'Kovatic', 'Campaign landing pages', 'Product landing pages', 'Service websites'] },
  { name: 'Agriculture & supply chain', items: ['Agri Value Chain'] },
];

// Tools identified on the résumé, grouped by the work they support.
export const TOOLS: { use: string; items: string }[] = [
  { use: 'Design and prototyping', items: 'Figma, Axure, Photoshop, Illustrator' },
  { use: 'Workshops and collaboration', items: 'Miro, Notion, Slack' },
  { use: 'AI-assisted research, ideation and builds', items: 'ChatGPT, Claude, Gemini' },
];
