// Project content. Narratives and captions come from Balasekaran-Portfolio-Copy.md;
// facts shown on screens come from the Behance artwork itself.
// Image keys refer to src/data/images.json ("<slug>/<name>").

export type Category = 'product' | 'web' | 'ux';

export const CATEGORY_LABEL: Record<Category, string> = {
  product: 'Product design',
  web: 'Web design',
  ux: 'UX analysis',
};

export type Shot = {
  key: string;
  alt: string;
  caption?: string;
};

export type Decision = {
  heading: string;
  question: string;
  response: string[];
  shots: Shot[];
};

export type Fact = { label: string; value: string };

type Base = {
  slug: string;
  title: string;
  categories: Category[];
  aiBuild?: boolean;
  earlier?: boolean;
  discipline: string; // e.g. "Product design · Retail operations · Web application"
  tile: string; // one sentence about the task, for the work index
  description: string; // meta description and page lede
  behance: string;
  live?: { label: string; href: string };
  next: string;
  thumbAlt: string;
};

export type CaseStudy = Base & {
  kind: 'case';
  skill: string;
  decisionLine: string;
  facts: Fact[];
  intro: string[];
  hero: Shot;
  heroDetail: Shot;
  decisions: Decision[];
  enables: string[];
  dataNote?: string;
};

export type Note = Base & {
  kind: 'note';
  facts: Fact[];
  intro: string[];
  choiceHeading: string;
  choice: string[];
  shots: Shot[];
  related?: { label: string; to: string; text: string };
};

export type Artifact = Base & {
  kind: 'artifact';
  intro: string[];
  shots: Shot[];
  artifact: { label: string; href: string };
};

export type Project = CaseStudy | Note | Artifact;

export const PROJECTS: Project[] = [
  {
    kind: 'case',
    slug: 'investment-advisor-workspace',
    title: 'Investment Advisor Workspace',
    categories: ['product'],
    discipline: 'UI/UX case study · Financial services · Web, tablet and mobile',
    skill: 'Information architecture',
    decisionLine: 'How do you give an advisor a practice-wide view and still make one client’s portfolio easy to find?',
    tile: 'A dashboard and navigation structure that take an advisor from the whole practice to a single family, portfolio or asset.',
    description:
      'How I structured an investment advisory workspace so advisors can read practice-wide performance and still find one client’s portfolio quickly.',
    facts: [
      { label: 'Audience', value: 'Investment advisors, fund managers and research analysts at a US advisory firm' },
      { label: 'Task', value: 'Review how the practice is performing, then narrow to a family, portfolio or asset' },
      { label: 'My contribution', value: 'UI/UX design: information architecture, typography and colour system, high-fidelity screens' },
      { label: 'Platform', value: 'Web, tablet and mobile' },
      { label: 'Tools', value: 'Figma and Miro' },
    ],
    intro: [
      'An investment advisor might start the day asking how the practice is performing, then narrow the question to a particular family, portfolio or asset. I designed an investment advisory interface that supports both levels of detail.',
    ],
    hero: {
      key: 'investment-advisor-workspace/advisor-dashboard',
      alt: 'Advisor dashboard with headline figures for assets under management, revenue, families, composites and portfolios, a benchmarking performance chart, and tables of families and top funds.',
      caption: 'A practice-wide view of assets, accounts and performance.',
    },
    heroDetail: {
      key: 'investment-advisor-workspace/advisor-benchmark-chart',
      alt: 'Benchmarking Performance chart comparing a composite with the S&P 500 and a sector index from May 2022 to April 2023, with period toggles from MTD to 5Y.',
      caption: 'Enlarged: the benchmarking chart from the dashboard.',
    },
    decisions: [
      {
        heading: 'Separate practice performance from individual records',
        question: 'An advisor needs the scale of the whole practice before deciding which client to open. How much belongs on the first screen?',
        response: [
          'The dashboard opens with five figures: assets under management, revenue generated, number of families, composites and portfolios. They answer “how big is the practice?” before anything else.',
          'Tables of families and top funds sit below the overview. Each row is a way into a specific record, so the overview never has to carry the detail itself.',
        ],
        shots: [
          {
            key: 'investment-advisor-workspace/advisor-dashboard-figures',
            alt: 'Headline figures: Asset Under Management, Total Revenue Generated, No. of Families, Total No. of Composites and Total No. of Portfolios.',
            caption: 'Five figures answer “how big is the practice?”',
          },
          {
            key: 'investment-advisor-workspace/advisor-dashboard-tables',
            alt: 'Families and Top 10 Funds tables with market value, MTD% and YTD% for each row, and a Top 10 / Bottom 10 toggle.',
            caption: 'The tables below the overview identify the records.',
          },
        ],
      },
      {
        heading: 'Give the advisor four starting points',
        question: 'Assets, portfolios and investors need different tools. How do you keep familiar destinations familiar without forcing every record into the same shape?',
        response: [
          'I organised the navigation around Assets, Portfolios, Investors, and Analytics & Reports. Assets and portfolios share destinations such as valuation and transactions, so moving between them feels consistent.',
          'Investor records have a different set of needs, including accounts, opportunities and tasks. Client statements sit under reporting, where an advisor would look for a document to share.',
        ],
        shots: [
          {
            key: 'investment-advisor-workspace/advisor-navigation-map',
            alt: 'Information architecture map: Home Page branches into Asset, Portfolio, Investor, and Analytics & Reports, each with its own sub-pages such as Valuation, Transactions, Accounts, Opportunities, Tasks and Client Statements.',
            caption: 'Four starting points, depending on what the advisor needs to investigate.',
          },
        ],
      },
      {
        heading: 'Show movement in a chart and keep the detail in tables',
        question: 'Figures say where the practice stands today. How does an advisor see whether performance is improving?',
        response: [
          'A benchmark chart gives performance a time dimension. The composite is drawn against the S&P 500 and a sector index, with period toggles from month-to-date to five years.',
          'Each format answers a different question: the figures show scale, the chart shows movement and the tables identify the records.',
        ],
        shots: [
          {
            key: 'investment-advisor-workspace/advisor-benchmark-chart',
            alt: 'Benchmarking Performance chart with Composite, S&P 500 and Sector Index lines and MTD, QTD, YTD, 1Y, 3Y and 5Y toggles.',
            caption: 'The chart shows how performance changes. The tables preserve the detail.',
          },
          {
            key: 'investment-advisor-workspace/advisor-tablet-screens',
            alt: 'Redesigned screens presented on tablets: dashboard, asset analytics with a bar chart, asset details and an asset list table.',
            caption: 'The redesigned screens, shown on tablets, carry the same structure into asset analytics and lists.',
          },
        ],
      },
    ],
    enables: [
      'See the scale of the practice — assets, revenue, families, composites and portfolios — on one screen.',
      'Compare composite performance with the S&P 500 and a sector index over a chosen period.',
      'Move from the overview to a specific family or fund through the tables.',
      'Start from an asset, a portfolio, an investor or a report, depending on the question.',
      'Find client statements under reporting when preparing something to share.',
    ],
    dataNote: 'Figures and charts in these screens are example data.',
    behance: 'https://www.behance.net/gallery/180080343/Finance-Application-Case-Study',
    next: 'retail-promotion-builder',
    thumbAlt: 'Advisor dashboard with headline figures and a benchmarking chart.',
  },
  {
    kind: 'case',
    slug: 'retail-promotion-builder',
    title: 'A&P Retail Promotion Builder',
    categories: ['product'],
    discipline: 'Product design · Retail operations · Web application',
    skill: 'Complex workflows',
    decisionLine: 'I split promotion setup into stages and gave retail teams two ways to add products.',
    tile: 'A step-by-step workspace for choosing which shops, products and rules belong to a retail promotion.',
    description:
      'How I turned retail promotion setup into a staged flow, with separate entry points for adding single items and long product lists.',
    facts: [
      { label: 'Audience', value: 'Retail teams who create and manage promotions and advertisements' },
      { label: 'Task', value: 'Define an offer, choose companies and shops, configure the promotion and add eligible items' },
      { label: 'My contribution', value: 'Product design of the guided setup flow' },
      { label: 'Platform', value: 'Web application' },
    ],
    intro: [
      'A retail promotion has several moving parts. Someone must define the offer, choose which companies and shops it applies to, configure the promotion and add the eligible items. I designed a guided setup flow that makes those decisions visible in order.',
    ],
    hero: {
      key: 'retail-promotion-builder/promotion-configuration',
      alt: 'Create Promotion at the Promotion Configuration step, 50% complete, with panels for promotion type, campaign, promotion mechanic, audiences, channel and remarks.',
      caption: 'Define the offer before selecting the shops and products it covers.',
    },
    heroDetail: {
      key: 'retail-promotion-builder/promotion-items-options',
      alt: 'Items step detail: Add Items, for searching individual items, next to Bulk Add, for preparing a data file.',
      caption: 'Enlarged: the two ways to add items.',
    },
    decisions: [
      {
        heading: 'Name every stage and show how far the user has come',
        question: 'Setting up a promotion means making many decisions across several screens. How does someone keep their place?',
        response: [
          'The progress indicator names each stage — Promotion Details, Companies & Shops, Promotion Configuration and Items — and shows the percentage completed.',
          'The group name stays at the top of every step, so the promotion keeps its identity while the user moves through the setup.',
        ],
        shots: [
          {
            key: 'retail-promotion-builder/promotion-progress-configuration',
            alt: 'Progress indicator at Promotion Configuration, 50% completed.',
            caption: 'Promotion Configuration: 50% completed.',
          },
          {
            key: 'retail-promotion-builder/promotion-progress-items',
            alt: 'Progress indicator at Items, 75% completed.',
            caption: 'Items: 75% completed. Both crops are shown at the same scale.',
          },
        ],
      },
      {
        heading: 'Give small offers and long product lists separate entry points',
        question: 'One promotion may cover a handful of products; another may cover a long list. Should both go through the same form?',
        response: [
          'The Items step offers two entry points. A user setting up a small offer can choose Add Items and search for each one. Someone working through a longer product list can use Bulk Add and prepare a data file instead.',
          'Both options sit side by side with a one-line explanation, so the choice depends on the size of the job rather than on knowing where a feature lives.',
        ],
        shots: [
          {
            key: 'retail-promotion-builder/promotion-items-bulk',
            alt: 'Promotion setup at the Items step, with separate options to add individual items or a bulk list.',
            caption: 'The same setup supports a single item or a bulk list.',
          },
        ],
      },
    ],
    enables: [
      'See which stage of the setup they are in and how much is left.',
      'Keep the promotion’s group name in view on every step.',
      'Add a few products one at a time by searching for them.',
      'Add a long product list in one go by preparing a data file.',
      'Step back to Promotion Configuration from the Items step, with the draft saved automatically if they leave.',
    ],
    behance: 'https://www.behance.net/gallery/201345743/Promotion-and-advertisement-management',
    next: 'course-management-analytics',
    thumbAlt: 'Create Promotion screen at the Promotion Configuration step.',
  },
  {
    kind: 'case',
    slug: 'course-management-analytics',
    title: 'Course Management & Analytics',
    categories: ['product'],
    discipline: 'Product design · Education · Web application',
    skill: 'Multi-role product design',
    decisionLine:
      'A course team needs to spot drafts. A learner needs to find the next lesson. I designed a different starting point for each.',
    tile: 'A course library for the team that manages courses, and a lesson view for the learner working through one.',
    description:
      'How I designed separate starting points for course teams and learners: a library that surfaces draft status, and a lesson view that keeps the outline in sight.',
    facts: [
      { label: 'Audience', value: 'Educators and administrators managing courses; learners taking them' },
      { label: 'Task', value: 'Find and manage courses in a catalogue; pick up the next lesson' },
      { label: 'My contribution', value: 'Product design of the course library, lesson view and learner management' },
      { label: 'Platform', value: 'Web application' },
    ],
    intro: [
      'Educators need to find and manage courses. Learners need to know where they left off. I designed the course library and lesson view around those different tasks.',
    ],
    hero: {
      key: 'course-management-analytics/course-lesson-player',
      alt: 'Lesson view: the video for “2. Sign up in Webflow” fills the main area, with the course outline beside it showing sections, lecture counts and a 25% finish mark.',
      caption: 'The lesson and its place in the course stay in view together.',
    },
    heroDetail: {
      key: 'course-management-analytics/course-lesson-outline',
      alt: 'Course outline detail: Getting Started section with four lectures, one ticked, the current lecture highlighted, and collapsed sections with lecture counts and durations.',
      caption: 'Enlarged: the outline beside the lesson.',
    },
    decisions: [
      {
        heading: 'Show course status before the card is opened',
        question: 'A course team scanning the catalogue needs to know which courses are still drafts. Should they have to open each one?',
        response: [
          'In the library, searchable cards combine a course image, title and status. A Draft label sits on the card itself, so the team can recognise unfinished work while scanning.',
          'Filters for user and recently created courses sit above the grid for narrowing a long catalogue.',
        ],
        shots: [
          {
            key: 'course-management-analytics/course-library',
            alt: 'Course library on a tablet: course cards with thumbnails, titles and orange Draft labels, plus All User and Recently Created filters.',
            caption: 'Course status is visible before opening a card.',
          },
        ],
      },
      {
        heading: 'Keep the lesson and the outline in view together',
        question: 'A learner returning to a course wants to continue, not hunt. What do they need to see while watching?',
        response: [
          'Inside a course, the current lesson takes the main area and the outline stays beside it. Sections, lecture counts and completion marks give the learner context while watching.',
          'The current lecture is highlighted in the outline, and Next Lecture sits at the top of the page.',
        ],
        shots: [
          {
            key: 'course-management-analytics/course-lesson-outline',
            alt: 'Course outline with the Getting Started section expanded, one lecture ticked and the current lecture highlighted.',
            caption: 'Sections, lecture counts and completion marks stay beside the video.',
          },
        ],
      },
      {
        heading: 'Give administrators a learner record next to the course list',
        question: 'Educators and administrators also monitor students. Where does that work live?',
        response: [
          'The project also covers course performance and student progress. In Learners, an administrator selects a learner from the list and sees their details and enrolled courses in the same view.',
        ],
        shots: [
          {
            key: 'course-management-analytics/course-learners',
            alt: 'Learners screen: a list of learners on the left and the selected learner’s details and enrolled course on the right.',
            caption: 'A learner’s details and enrolled courses sit beside the list.',
          },
        ],
      },
    ],
    enables: [
      'Course teams can spot draft courses while scanning the library.',
      'Course teams can search and filter a long catalogue.',
      'Learners can see where the current lesson sits in the course and how much of a section they have finished.',
      'Learners can move straight to the next lecture.',
      'Administrators can open a learner’s record and see their enrolled courses.',
    ],
    behance: 'https://www.behance.net/gallery/201025925/Course-Management-and-Analytics-Platform',
    next: 'emc-learner-reviews',
    thumbAlt: 'Lesson view with the video player and course outline.',
  },
  {
    kind: 'note',
    slug: 'emc-learner-reviews',
    title: 'EMC Learner Reviews',
    categories: ['web'],
    aiBuild: true,
    discipline: 'Web design · Responsive UI · AI-assisted development with Claude',
    tile: 'A live, responsive review page that lets prospective learners choose between reading feedback and watching someone tell their story.',
    description:
      'A responsive learner reviews page for Error Makes Clever, designed and built with AI-assisted development. Read reviews or watch video stories from the first screen.',
    facts: [
      { label: 'Audience', value: 'People deciding whether to join an EMC course' },
      { label: 'Purpose', value: 'Let a prospective learner hear from people who have already taken a course' },
      { label: 'Platform', value: 'Responsive website, live at errormakesclever.com/review' },
      { label: 'Built with', value: 'Claude, for AI-assisted development' },
    ],
    intro: [
      'Before joining a course, a learner may want to hear from someone who has already taken it. I designed the EMC reviews page around that moment. Learner portraits surround the opening message, and two actions offer a choice between reading reviews and watching video stories.',
    ],
    choiceHeading: 'Read or watch, from the first screen',
    choice: [
      'A visitor with a minute to spare can start with written feedback. Someone who wants a fuller account can go straight to video. On the mobile layout, the headline and both choices stay together.',
      'I used Claude during development to carry this design into the website.',
    ],
    shots: [
      {
        key: 'emc-learner-reviews/emc-reviews-desktop-phone',
        alt: 'EMC reviews page on desktop and phone: “Real People. Real Progress. Real Experiences.” surrounded by learner portraits, with Read the Reviews and Watch video stories.',
        caption: 'Learner faces introduce the people behind the reviews.',
      },
      {
        key: 'emc-learner-reviews/emc-reviews-actions',
        alt: 'The two review actions: a green Read the Reviews button and a Watch video stories link, with Google, Trustpilot and LinkedIn listed as sources.',
        caption: 'Read or watch. Both routes are available from the first screen.',
      },
      {
        key: 'emc-learner-reviews/emc-reviews-phone',
        alt: 'Phone layout of the reviews hero, with the headline, Read the Reviews and Watch video stories together on one screen.',
        caption: 'On a phone, the headline and both choices stay together.',
      },
    ],
    live: { label: 'Explore the live review page', href: 'https://www.errormakesclever.com/review' },
    related: {
      label: 'EMC Main Website',
      to: '/work/emc-main-website',
      text: 'The homepage and the reviews page form a pair.',
    },
    behance: 'https://www.behance.net/gallery/259638067/Design-to-Development-with-Claude-AI',
    next: 'quest-stock-research',
    thumbAlt: 'EMC reviews page on desktop and phone.',
  },
  {
    kind: 'note',
    slug: 'quest-stock-research',
    title: 'Quest Stock Research Workspace',
    categories: ['product'],
    discipline: 'Product design · Investment research · Web application',
    tile: 'Company analysis screens that keep a stock in context while a researcher moves between valuation, cash flow and peer comparison.',
    description:
      'Interface design for Quest, a division of Canaccord Genuity: company analysis and peer comparison for institutional investors.',
    facts: [
      { label: 'Audience', value: 'Institutional investors evaluating global companies' },
      { label: 'Purpose', value: 'Move between valuation, risk, cash flow and peer comparison without losing the company' },
      { label: 'Platform', value: 'Web application' },
    ],
    intro: [
      'Quest, a division of Canaccord Genuity, serves institutional investors evaluating global companies. My interface work focused on keeping the company in context while a researcher moves between valuation, risk, cash flow and peer comparison.',
    ],
    choiceHeading: 'Anchor every view to the company',
    choice: [
      'On the company screen, the name, ticker and key figures sit above the analysis tabs. In the comparison view, the researcher can narrow the peer selection by sector, industry group and industry.',
      'The structure keeps two questions distinct: what do we know about this company, and which other company makes a useful comparison?',
    ],
    shots: [
      {
        key: 'quest-stock-research/quest-company-summary',
        alt: 'Quest company summary: Quest View commentary, a Need a Forecast panel, and Cash Flow Returns and Capital Growth charts beneath a row of valuation figures.',
        caption: 'The company header anchors each analysis view.',
      },
      {
        key: 'quest-stock-research/quest-company-compare',
        alt: 'Company header for Trustpilot (TRST) with key figures, above a Compare panel with Sector, Industrial Group, Industry and Select Company fields and two companies side by side.',
        caption: 'Sector and industry selections give the peer comparison a clear basis.',
      },
    ],
    behance: 'https://www.behance.net/gallery/220119685/Stock-Analytical-Tool',
    next: 'employee-self-service',
    thumbAlt: 'Quest company header and peer comparison.',
  },
  {
    kind: 'note',
    slug: 'employee-self-service',
    title: 'Employee Self Service',
    categories: ['product'],
    discipline: 'Product design · HR operations · Web application',
    tile: 'An HR portal that answers everyday questions about leave, missed punches and requests from one dashboard.',
    description:
      'An employee self-service portal: a shared dashboard for profile, leave, holidays and shortfall hours, and a leave report that pairs balances with past requests.',
    facts: [
      { label: 'Audience', value: 'Employees, and the approvers who review their requests' },
      { label: 'Purpose', value: 'Answer everyday HR questions without asking someone' },
      { label: 'Platform', value: 'Web application' },
    ],
    intro: [
      'Employees use the portal for everyday questions. How much leave do I have? Did I miss a punch? What happened to my request? I brought profile information, leave balances, upcoming holidays and shortfall hours into a shared dashboard.',
    ],
    choiceHeading: 'Give a time-sensitive shortfall its own place',
    choice: [
      'The alert at the top of the dashboard gives a time-sensitive shortfall its own place, above the everyday overview.',
      'The leave report pairs a balance by leave type with dated requests. Employees can check what is available and look back at the reason and duration of a previous request. The broader workflow also covers on-duty requests, missed punches and leave review by the responsible approver.',
    ],
    shots: [
      {
        key: 'employee-self-service/ess-dashboard',
        alt: 'ESS dashboard with a shortfall alert across the top, profile summary, leave details donut, upcoming holidays, shortfall report, attendance and birthday wishes.',
        caption: 'A shortfall alert sits above the everyday employee overview.',
      },
      {
        key: 'employee-self-service/ess-leave-details',
        alt: 'Employee Leave Details: total, casual, sick and privilege leave balances above a table of requests with dates, category, reason and status.',
        caption: 'Available leave and the requests behind it appear in the same report.',
      },
    ],
    behance: 'https://www.behance.net/gallery/201017233/Employee-Self-Service',
    next: 'engagement-letter-workspace',
    thumbAlt: 'Employee Self Service dashboard.',
  },
  {
    kind: 'note',
    slug: 'engagement-letter-workspace',
    title: 'Engagement Letter Workspace',
    categories: ['product'],
    discipline: 'Product design · Document operations · Web application',
    tile: 'A workspace for preparing engagement letters from reusable templates, one at a time or in bulk.',
    description:
      'A document workspace for engagement letters: reusable templates, bulk generation and a letters dashboard that tracks each document and its batch.',
    facts: [
      { label: 'Audience', value: 'Teams preparing engagement letters for clients' },
      { label: 'Purpose', value: 'Keep letter language consistent while client, signatory and tax year change' },
      { label: 'Platform', value: 'Web application' },
    ],
    intro: [
      'Teams preparing engagement letters need consistent language across documents, but the client, signatory and tax year can change. I designed a workspace around reusable templates and bulk generation.',
    ],
    choiceHeading: 'Give the letters table two useful scopes',
    choice: [
      'A client list keeps identifying details together, while the letters dashboard tracks individual documents and the batch they belong to.',
      'My Letters and All Letters give the table two useful scopes. A user can look for their own work or search across the wider set. Letter ID, client, office, tax year and template help distinguish similar records.',
    ],
    shots: [
      {
        key: 'engagement-letter-workspace/letters-dashboard',
        alt: 'Letters dashboard table with letter ID, letter name, client, office, tax year, template, partner and status, a Bulk Letter Generation button and a row action menu.',
        caption: 'A batch can contain many letters. Each letter still has its own identity.',
      },
      {
        key: 'engagement-letter-workspace/letters-manage-client',
        alt: 'Manage Client: a list of clients with client ID, name, return type code, signatory and spouse names.',
        caption: 'Client and signatory details support repeatable document preparation.',
      },
    ],
    behance: 'https://www.behance.net/gallery/201015073/Agreement-Letter-Creatation-Application',
    next: 'saree-storefront',
    thumbAlt: 'Engagement letters dashboard table.',
  },
  {
    kind: 'note',
    slug: 'saree-storefront',
    title: 'Saree Storefront',
    categories: ['web'],
    discipline: 'E-commerce · Responsive web design',
    tile: 'A fashion storefront built around the words people shop with, from Nine Yards Cotton to Kanchipuram Checks.',
    description:
      'A responsive saree storefront with two routes into the collection: an opening photograph, and a category row named after the fabrics shoppers ask for.',
    facts: [
      { label: 'Audience', value: 'Saree shoppers, some with a fabric or weave in mind' },
      { label: 'Purpose', value: 'Offer a route for browsing and a route for a specific preference' },
      { label: 'Platform', value: 'Responsive website, desktop and mobile' },
    ],
    intro: [
      'Some shoppers arrive with a fabric or weave in mind. Others want to see what has just come in. I designed two routes into the collection. The opening photograph introduces the sarees, while the category row gives a shopper with a specific preference an immediate place to start.',
    ],
    choiceHeading: 'Help shoppers recognise a category',
    choice: [
      'Small fabric images sit next to names such as Tussar Silk, Nine Yards Cotton and Kanchipuram Checks. The labels preserve distinctions that matter when buying a saree.',
      'On mobile, the category row leads into New Arrivals, where shoppers can see individual pieces, prices and a save action.',
    ],
    shots: [
      {
        key: 'saree-storefront/saree-desktop-hero',
        alt: 'Desktop storefront hero: “Where Every Saree Tells a Story” beside a photograph of a woman in a pink silk saree.',
        caption: 'The opening photograph introduces the collection.',
      },
      {
        key: 'saree-storefront/saree-category-strip',
        alt: 'Shop by Category row with circular fabric swatches labelled Budget Silk, Pop, Nine Yards Cotton, Kanchipuram Checks, Tussar Silk and more.',
        caption: 'Fabric samples make the collection names easier to recognise.',
      },
      {
        key: 'saree-storefront/saree-mobile-new-arrivals',
        alt: 'Mobile layout: Shop by Category swatches followed by New Arrivals with two sarees, prices and save buttons.',
        caption: 'On mobile, shoppers move from a weave they know to individual pieces and prices.',
      },
    ],
    behance: 'https://www.behance.net/gallery/245518845/Ecommerce',
    next: 'emc-main-website',
    thumbAlt: 'Saree storefront hero on desktop.',
  },
  {
    kind: 'note',
    slug: 'emc-main-website',
    title: 'EMC Main Website',
    categories: ['web'],
    aiBuild: true,
    discipline: 'Web design · Education · AI-assisted development with Claude',
    tile: 'A live, responsive homepage for people exploring technology education, designed and developed with Claude.',
    description:
      'A responsive homepage for Error Makes Clever, designed and developed with AI-assisted development. The promise and the primary action stay prominent on desktop and phone.',
    facts: [
      { label: 'Audience', value: 'People exploring technology education at EMC' },
      { label: 'Purpose', value: 'Introduce the school and give visitors who know what they want a direct route in' },
      { label: 'Platform', value: 'Responsive website, live at errormakesclever.com' },
      { label: 'Built with', value: 'Claude, for AI-assisted development' },
    ],
    intro: [
      'I designed and developed a responsive homepage for people exploring technology education at EMC. The opening message speaks to the learner’s ambition. The navigation gives visitors who already know what they want a direct route into the site.',
    ],
    choiceHeading: 'Keep the promise and the next step visible at every size',
    choice: [
      'The desktop and mobile designs keep the same promise and primary action prominent. The introduction changes shape across screen sizes while the next step stays visible.',
      'The homepage and learner reviews page form a pair. One introduces the school. The other gives a prospective learner somewhere to hear from students before making a decision.',
    ],
    shots: [
      {
        key: 'emc-main-website/emc-home-desktop-phone',
        alt: 'EMC homepage on desktop and phone: “Don’t just learn technology. Build a future with confidence.” with a Start Your Journey with EMC button.',
        caption: 'The introduction changes shape across screen sizes while the next step stays visible.',
      },
      {
        key: 'emc-main-website/emc-home-phone',
        alt: 'EMC homepage on a phone, with the headline, Start Your Journey with EMC button and headline figures stacked.',
        caption: 'On a phone, the headline and primary action stay together.',
      },
    ],
    live: { label: 'Visit the EMC website', href: 'https://www.errormakesclever.com/' },
    related: {
      label: 'EMC Learner Reviews',
      to: '/work/emc-learner-reviews',
      text: 'The reviews page is the homepage’s companion.',
    },
    behance: 'https://www.behance.net/gallery/259637003/Design-to-Development-with-Claude-AI',
    next: 'lecture-head-waitlist',
    thumbAlt: 'EMC homepage on desktop and phone.',
  },
  {
    kind: 'note',
    slug: 'lecture-head-waitlist',
    title: 'Lecture Head LMS Waitlist Page',
    categories: ['web'],
    discipline: 'SaaS marketing · Landing page design',
    tile: 'A waitlist landing page that explains an LMS to course creators by showing the admin dashboard they would use.',
    description:
      'A waitlist landing page for the Lecture Head LMS, with a preview of the admin dashboard directly below the headline.',
    facts: [
      { label: 'Audience', value: 'Course creators considering a new LMS' },
      { label: 'Purpose', value: 'Explain the product before visitors can try it, and collect waitlist sign-ups' },
      { label: 'Platform', value: 'Marketing website' },
    ],
    intro: [
      'How do you explain an LMS to a course creator before they can try it? I put a preview of the admin dashboard directly below the headline and waitlist action.',
    ],
    choiceHeading: 'Show the product before asking for a sign-up',
    choice: [
      'Revenue, enrollment, courses and transactions give visitors a concrete picture of what they would manage. The navigation lets them explore features, how the platform works and testimonials before joining the waitlist.',
    ],
    shots: [
      {
        key: 'lecture-head-waitlist/lecturehead-hero-dashboard',
        alt: 'Lecture Head landing page: “Build, Launch & Scale Courses All in One Powerful LMS” with a Join Waitlist button above a dashboard preview showing revenue, students, enrollment and recent transactions.',
        caption: 'The product preview gives course creators something concrete to evaluate before requesting early access.',
      },
    ],
    behance: 'https://www.behance.net/gallery/244416517/Product-Landing-Page',
    next: 'agnel-john-landing',
    thumbAlt: 'Lecture Head landing page hero with dashboard preview.',
  },
  {
    kind: 'note',
    slug: 'agnel-john-landing',
    title: 'Agnel John Course Business Landing Page',
    categories: ['web'],
    discipline: 'Personal brand · Education marketing',
    tile: 'A landing page for educators that leads with a founder’s story and gets to the enrollment button quickly.',
    description:
      'A personal-brand landing page for educators, built around Agnel John’s business story and a clear route to enrollment.',
    facts: [
      { label: 'Audience', value: 'Educators exploring how to position and grow a course business' },
      { label: 'Purpose', value: 'Introduce the offer through the founder’s story and lead to enrollment' },
      { label: 'Platform', value: 'Marketing website' },
    ],
    intro: [
      'I designed a landing page for educators exploring how to position and grow a course business. The hero leads with Agnel John’s own business story.',
    ],
    choiceHeading: 'Make the opening claim easy to scan',
    choice: [
      'Oversized number tiles make the opening claim easy to scan, then a short supporting line explains what visitors can learn. The enrollment button comes immediately after that explanation.',
      'The figures in the headline belong to Agnel John’s story; they are not a result of this design.',
    ],
    shots: [
      {
        key: 'agnel-john-landing/agnel-hero',
        alt: 'Landing page hero: “I Scaled to 10 Crore in 03 years.” with the numbers in dark tiles, a supporting line and an Enroll Now button.',
        caption: 'The founder’s story introduces the offer. The supporting line tells educators what they can learn.',
      },
    ],
    behance: 'https://www.behance.net/gallery/244415975/Landing-page',
    next: 'emc-earlier-landing-review',
    thumbAlt: 'Agnel John landing page hero with number tiles.',
  },
  {
    kind: 'note',
    slug: 'emc-earlier-landing-review',
    title: 'EMC Earlier Landing and Review Design',
    categories: ['web'],
    earlier: true,
    discipline: 'Web design · Course discovery · Earlier design',
    tile: 'An earlier EMC homepage that introduced the school through its teaching approach before pointing to courses and webinars.',
    description:
      'An earlier homepage design for Error Makes Clever, connecting the teaching promise to headline figures, employer logos and featured programmes.',
    facts: [
      { label: 'Audience', value: 'First-time visitors to EMC' },
      { label: 'Purpose', value: 'Help a visitor understand the school before choosing what to explore' },
      { label: 'Platform', value: 'Website' },
    ],
    intro: [
      'This earlier EMC design introduced the school through its teaching approach and gave live courses and webinars distinct places in the navigation.',
    ],
    choiceHeading: 'Explain the school before the catalogue',
    choice: [
      'The homepage moves from the school’s promise to headline figures, employer logos and featured offerings. The sequence helps a first-time visitor understand the school before choosing what to explore.',
    ],
    shots: [
      {
        key: 'emc-earlier-landing-review/emc-earlier-homepage',
        alt: 'Earlier EMC homepage with a blue accent: “Helping you become outstanding by making tech simple & unforgettable”, headline figures, employer logos and a featured bootcamp card.',
        caption: 'An early EMC homepage connects the teaching promise to course discovery.',
      },
      {
        key: 'emc-earlier-landing-review/emc-earlier-laptop',
        alt: 'The earlier EMC homepage presented on a laptop resting on a rock.',
        caption: 'The earlier design as presented on Behance.',
      },
    ],
    related: {
      label: 'EMC Main Website',
      to: '/work/emc-main-website',
      text: 'See the current EMC homepage for comparison.',
    },
    behance: 'https://www.behance.net/gallery/218087709/Landing-and-Review-Page-UI',
    next: 'stupidpreneur-motion-concept',
    thumbAlt: 'Earlier EMC homepage with a blue accent.',
  },
  {
    kind: 'note',
    slug: 'stupidpreneur-motion-concept',
    title: 'Stupidpreneur Website Motion Concept',
    categories: ['web'],
    discipline: 'Web design · Interaction concept',
    tile: 'A type-led marketing site concept that explores how motion can support a headline without making the page hard to read.',
    description: 'A type-led website concept for Stupidpreneur, exploring motion while keeping the page readable as a still frame.',
    facts: [
      { label: 'Audience', value: 'Visitors to the Stupidpreneur newsletter and community' },
      { label: 'Purpose', value: 'Explore how motion can draw attention to the main message' },
      { label: 'Platform', value: 'Website concept' },
    ],
    intro: [
      'I explored a type-led marketing site for Stupidpreneur. The opening composition gives the headline most of the space, with a short explanation and two actions below.',
    ],
    choiceHeading: 'Let the headline set the hierarchy',
    choice: [
      'A restrained green accent ties the navigation and brand details together. The concept explores how motion can draw attention to the main message while leaving the page readable in a still frame.',
    ],
    shots: [
      {
        key: 'stupidpreneur-motion-concept/stupidpreneur-hero',
        alt: 'Stupidpreneur homepage hero: “Design Better B2B Lending Experiences” with a short explanation, Join the Revolution and Explore Our Course buttons, and a row of partner logos.',
        caption: 'The headline establishes the hierarchy before motion enters the page.',
      },
      {
        key: 'stupidpreneur-motion-concept/stupidpreneur-laptop',
        alt: 'The Stupidpreneur concept shown on a floating laptop over a dark landscape.',
        caption: 'The concept visual as presented on Behance.',
      },
    ],
    behance: 'https://www.behance.net/gallery/218084273/Website-with-animation-Concept',
    next: 'changepond-team-page',
    thumbAlt: 'Stupidpreneur homepage hero.',
  },
  {
    kind: 'note',
    slug: 'changepond-team-page',
    title: 'Changepond Creative Team Page',
    categories: ['web'],
    discipline: 'Corporate website · Visual design',
    tile: 'A team introduction page built around one detail designers recognise: a selection box around the word “Creative”.',
    description: 'A team page for Changepond, using a design-tool selection box as the visual signature of the creative team.',
    facts: [
      { label: 'Audience', value: 'Visitors getting to know Changepond’s creative team' },
      { label: 'Purpose', value: 'Introduce the team’s identity, then its work' },
      { label: 'Platform', value: 'Corporate website' },
    ],
    intro: [
      'I designed a team introduction for Changepond around one visual detail familiar to designers: a selection box around the word “Creative.”',
    ],
    choiceHeading: 'Turn one word into the page’s signature',
    choice: [
      'A blue network illustration carries that accent across the dark hero. The panel below shifts from the team’s identity to an overview of its work, giving the page a clear change of pace.',
    ],
    shots: [
      {
        key: 'changepond-team-page/changepond-hero-about',
        alt: 'Dark hero reading “Welcome to our Creative Team”, with “Creative” inside a blue selection box, a glowing network illustration, and an About Our Team panel below.',
        caption: 'A selection box turns a single word into the visual signature of the team page.',
      },
    ],
    behance: 'https://www.behance.net/gallery/154671647/Team-page',
    next: 'thanima-kitchen',
    thumbAlt: 'Changepond team page hero with the word Creative in a selection box.',
  },
  {
    kind: 'note',
    slug: 'thanima-kitchen',
    title: 'Thanima Kitchen Restaurant Website',
    categories: ['web'],
    discipline: 'Restaurant website · UI design',
    tile: 'A restaurant homepage that pairs a recognisable dish with an offer visitors can act on.',
    description: 'A restaurant website for Thanima Kitchen: a featured dish and offer up front, with the menu as a second route.',
    facts: [
      { label: 'Audience', value: 'Hungry visitors deciding what to order' },
      { label: 'Purpose', value: 'Offer a quick order route and a browsing route' },
      { label: 'Platform', value: 'Website' },
    ],
    intro: ['I built the opening layout around a dish visitors can recognise and an offer they can act on.'],
    choiceHeading: 'One route to order, one route to browse',
    choice: [
      'The kizhi parotta photograph sits opposite the offer, with Order Now directly below it. The menu begins beneath the hero, so someone who wants to browse has a clear second route.',
    ],
    shots: [
      {
        key: 'thanima-kitchen/thanima-hero-menu',
        alt: 'Thanima Kitchen homepage: “Party Time!” offer for kizhi parotta with an Order Now button beside a plated dish, and the Explore Our Menu section beneath.',
        caption: 'Order the featured dish or keep scrolling to explore the menu.',
      },
    ],
    behance: 'https://www.behance.net/gallery/128355947/Restaurant-website',
    next: 'hiscox-ux-analysis',
    thumbAlt: 'Thanima Kitchen hero with the featured dish and offer.',
  },
  {
    kind: 'artifact',
    slug: 'hiscox-ux-analysis',
    title: 'Hiscox UX Analysis',
    categories: ['ux'],
    discipline: 'UX analysis · Figma',
    tile: 'A UX analysis of the Hiscox experience, documented in Figma.',
    description: 'A UX analysis of the Hiscox experience. The original review is documented in Figma.',
    intro: ['A UX analysis of the Hiscox experience, documented in Figma. Open the analysis to explore the original review.'],
    shots: [
      {
        key: 'hiscox-ux-analysis/hiscox-cover',
        alt: 'Red cover reading “Hiscox UX Analysis” beneath the Hiscox logo.',
        caption: 'Hiscox UX analysis · Original review in Figma.',
      },
    ],
    artifact: {
      label: 'View analysis in Figma',
      href: 'https://www.figma.com/design/Esv2HY69NzdMj5aEz6NYxz/Hiscox-UX-Analysis?node-id=1-9814',
    },
    behance: 'https://www.behance.net/gallery/201184035/UX-Analysis',
    next: 'investment-advisor-workspace',
    thumbAlt: 'Hiscox UX Analysis cover.',
  },
];

export const FEATURED = ['investment-advisor-workspace', 'retail-promotion-builder', 'course-management-analytics'];

export const projectBySlug = (slug: string | undefined) => PROJECTS.find((p) => p.slug === slug);
