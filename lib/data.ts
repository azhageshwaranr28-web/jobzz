export type VerificationStatus = "verified" | "source" | "review";

export type Job = {
  id: string;
  title: string;
  company: string;
  location: string;
  region: "India" | "World";
  workplace: "Remote" | "Hybrid" | "On-site";
  type: "Full-time" | "Part-time" | "Contract" | "Internship";
  category: string;
  salary: string;
  salaryListed: boolean;
  posted: string;
  source: string;
  sourceUrl: string;
  applyUrl: string;
  description: string;
  requirements: string[];
  skills: string[];
  verification: VerificationStatus;
  checks: string[];
  color: string;
  logoUrl?: string;
};

export type Profile = {
  fullName: string;
  headline: string;
  location: string;
  experienceYears: number;
  skills: string[];
  resumeText: string;
  preferences: {
    roles: string[];
    locations: string[];
    jobTypes: string[];
    salaryMin: number;
    remoteOnly: boolean;
  };
};

export type ApplicationStatus =
  | "saved"
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "rejected"
  | "withdrawn";

export type ApplicationRecord = {
  id: string;
  jobId: string;
  title: string;
  company: string;
  location: string;
  status: ApplicationStatus;
  appliedAt: string | null;
  notes: string;
  sourceUrl: string;
  updatedAt: string;
  isDemo?: boolean;
};

export const defaultProfile: Profile = {
  fullName: "",
  headline: "Full-stack & AI engineer",
  location: "Bengaluru, India",
  experienceYears: 3,
  skills: ["React", "TypeScript", "Node.js", "Python", "Cloud", "SQL"],
  resumeText: "",
  preferences: {
    roles: ["Software Engineer", "Full Stack", "AI / ML"],
    locations: ["Bengaluru", "India", "Remote"],
    jobTypes: ["Full-time"],
    salaryMin: 0,
    remoteOnly: false,
  },
};

const reviewChecks = [
  "Official listing opened once",
  "Second independent Arena-agent check pending",
];

// Research leads only. These are never included in the apply-ready job inventory.
export const reviewLeads: Job[] = [
  {
    id: "google-data-ai-engineer",
    title: "Data and AI Engineer",
    company: "Google",
    location: "Hyderabad & Bengaluru, India",
    region: "India",
    workplace: "Hybrid",
    type: "Full-time",
    category: "Data & AI",
    salary: "Not listed",
    salaryListed: false,
    posted: "Dec 24, 2026",
    source: "Google Careers",
    sourceUrl: "https://www.google.com/about/careers/applications/jobs/results/88935756050899654-data-and-ai-engineer",
    applyUrl: "https://www.google.com/about/careers/applications/jobs/results/88935756050899654-data-and-ai-engineer",
    description:
      "Design and deploy scalable data pipelines on Google Cloud, develop machine learning models for production, and help customers modernize data and AI solutions.",
    requirements: [
      "Cloud-native architecture and software delivery experience",
      "Generative AI and ML system experience",
      "Big data, SQL, NoSQL, and API design fundamentals",
      "Bachelor’s degree or equivalent practical experience",
    ],
    skills: ["Python", "SQL", "Cloud", "Machine Learning", "AI", "API"],
    verification: "review",
    checks: reviewChecks,
    color: "#4285f4",
  },
  {
    id: "zimperium-ai-devops",
    title: "AI Software Engineer (DevOps)",
    company: "Zimperium",
    location: "India (Remote) / Bengaluru",
    region: "India",
    workplace: "Remote",
    type: "Full-time",
    category: "DevOps & Cloud",
    salary: "Not listed",
    salaryListed: false,
    posted: "Recently added",
    source: "Zimperium · Lever",
    sourceUrl: "https://jobs.lever.co/zimperium/5b35759a-d445-4fcb-b255-d719330af055",
    applyUrl: "https://jobs.lever.co/zimperium/5b35759a-d445-4fcb-b255-d719330af055/apply",
    description:
      "Build scalable infrastructure platforms, automation frameworks, and cloud-native services for an enterprise mobile security team.",
    requirements: [
      "Strong Python and production backend experience",
      "AWS, GCP, Azure, or OCI cloud knowledge",
      "Docker, Kubernetes, Linux, and CI/CD experience",
      "Infrastructure-as-code and distributed systems experience",
    ],
    skills: ["Python", "AWS", "Docker", "Kubernetes", "CI/CD", "API"],
    verification: "review",
    checks: reviewChecks,
    color: "#7656d6",
  },
  {
    id: "sonatype-full-stack",
    title: "Senior Full Stack Software Engineer",
    company: "Sonatype",
    location: "Hyderabad, India",
    region: "India",
    workplace: "Hybrid",
    type: "Full-time",
    category: "Engineering",
    salary: "Competitive compensation",
    salaryListed: true,
    posted: "Recently added",
    source: "Sonatype · Lever",
    sourceUrl: "https://jobs.lever.co/sonatype/0bb269f9-2045-40f1-a3b3-77a2bb7b26c6",
    applyUrl: "https://jobs.lever.co/sonatype/0bb269f9-2045-40f1-a3b3-77a2bb7b26c6/apply",
    description:
      "Build scalable full-stack applications and APIs for software supply chain security products across the entire software development lifecycle.",
    requirements: [
      "5+ years of full-stack engineering experience",
      "React, JavaScript/TypeScript, and Java",
      "REST APIs, microservices, and relational databases",
      "Cloud, Docker, Kubernetes, and CI/CD experience",
    ],
    skills: ["React", "TypeScript", "Java", "Node.js", "PostgreSQL", "Cloud"],
    verification: "review",
    checks: reviewChecks,
    color: "#e76f51",
  },
  {
    id: "entrata-full-stack",
    title: "Software Engineer (PHP, Node.js & React)",
    company: "Entrata",
    location: "Pune, India",
    region: "India",
    workplace: "On-site",
    type: "Full-time",
    category: "Engineering",
    salary: "Not listed",
    salaryListed: false,
    posted: "Recently added",
    source: "Entrata · Lever",
    sourceUrl: "https://jobs.lever.co/entrata/56e76067-109c-4f3b-87c2-4374a96eb51f",
    applyUrl: "https://jobs.lever.co/entrata/56e76067-109c-4f3b-87c2-4374a96eb51f/apply",
    description:
      "Own features from design to production across PHP and Node.js services, React front ends, and Postgres data models for property management technology.",
    requirements: [
      "5+ years of production software development",
      "PHP, Node.js, Express.js, and React",
      "PostgreSQL schema and query optimization",
      "RESTful APIs, automated tests, and Agile delivery",
    ],
    skills: ["Node.js", "React", "JavaScript", "PostgreSQL", "API", "Testing"],
    verification: "review",
    checks: reviewChecks,
    color: "#0d9488",
  },
  {
    id: "microsoft-cx-engineer",
    title: "Principal Customer Experience Engineer Manager",
    company: "Microsoft",
    location: "Bengaluru, India",
    region: "India",
    workplace: "Hybrid",
    type: "Full-time",
    category: "Customer Engineering",
    salary: "Not listed",
    salaryListed: false,
    posted: "Dec 24, 2026",
    source: "Microsoft Careers",
    sourceUrl: "https://apply.careers.microsoft.com/careers/job/1970393557162210?hl=en",
    applyUrl: "https://apply.careers.microsoft.com/careers/apply?pid=1970393557162210&hl=en",
    description:
      "Lead a technical customer experience team for Microsoft Security, owning regional delivery, customer escalations, crisis response, and engineering quality.",
    requirements: [
      "10+ years in technology, cloud, security, or customer experience",
      "8+ years in customer-facing technical security roles",
      "6+ years leading technical customer-facing teams",
      "Experience with Microsoft Security product families",
    ],
    skills: ["Leadership", "Customer Experience", "Security", "Cloud", "Strategy"],
    verification: "review",
    checks: reviewChecks,
    color: "#0078d4",
  },
  {
    id: "fluence-full-stack",
    title: "Full-Stack Developer",
    company: "Fluence International",
    location: "Worldwide · Remote",
    region: "World",
    workplace: "Remote",
    type: "Contract",
    category: "Engineering",
    salary: "$3.5k–$5k / month",
    salaryListed: true,
    posted: "Verified 16h ago",
    source: "Remotive",
    sourceUrl: "https://remotive.com/remote-jobs/software-development/full-stack-developer-2091165",
    applyUrl: "https://remotive.com/remote-jobs/software-development/full-stack-developer-2091165",
    description:
      "Build secure, well-documented full-stack web applications and APIs for B2B products used by clinicians, researchers, and organizations.",
    requirements: [
      "3+ years of full-stack or frontend-heavy engineering",
      "React, Next.js, TypeScript, and JavaScript",
      "Production AWS experience and web security knowledge",
      "Excellent asynchronous communication and ownership",
    ],
    skills: ["React", "Next.js", "TypeScript", "Node.js", "AWS", "Security"],
    verification: "review",
    checks: ["Remotive listing opened once", "Second independent Arena-agent check pending"],
    color: "#e85d75",
  },
];

export type SourceInfo = {
  name: string;
  domain: string;
  region: string;
  kind: "Live feed" | "Direct portal" | "ATS directory";
  url: string;
  description: string;
};

export const sources: SourceInfo[] = [
  { name: "Remotive", domain: "remotive.com", region: "Worldwide · Remote", kind: "Live feed", url: "https://remotive.com/remote-jobs", description: "Remote roles with source attribution and original listing links." },
  { name: "Arbeitnow", domain: "arbeitnow.com", region: "Europe · Remote", kind: "Live feed", url: "https://www.arbeitnow.com/job-board", description: "A public job board feed covering European and remote opportunities." },
  { name: "Google Careers", domain: "careers.google.com", region: "India · Worldwide", kind: "Direct portal", url: "https://careers.google.com/", description: "Official Google roles, locations, and application flow." },
  { name: "Microsoft Careers", domain: "careers.microsoft.com", region: "India · Worldwide", kind: "Direct portal", url: "https://careers.microsoft.com/", description: "Official Microsoft India and global openings." },
  { name: "LinkedIn Jobs", domain: "linkedin.com", region: "India · Worldwide", kind: "Direct portal", url: "https://www.linkedin.com/jobs/", description: "Professional network job search and employer applications." },
  { name: "Indeed India", domain: "in.indeed.com", region: "India · Worldwide", kind: "Direct portal", url: "https://in.indeed.com/", description: "Broad job search across roles, cities, and employment types." },
  { name: "Naukri", domain: "naukri.com", region: "India", kind: "Direct portal", url: "https://www.naukri.com/", description: "A widely used Indian job portal for local and national roles." },
  { name: "Monster India", domain: "monsterindia.com", region: "India", kind: "Direct portal", url: "https://www.monsterindia.com/", description: "Indian job search with city and category filters." },
  { name: "Shine", domain: "shine.com", region: "India", kind: "Direct portal", url: "https://www.shine.com/", description: "Indian job listings and recruiter discovery." },
  { name: "Glassdoor", domain: "glassdoor.co.in", region: "India · Worldwide", kind: "Direct portal", url: "https://www.glassdoor.co.in/", description: "Jobs alongside company reviews and salary information." },
  { name: "Wellfound", domain: "wellfound.com", region: "Startups · Remote", kind: "Direct portal", url: "https://wellfound.com/jobs", description: "Startup roles, remote work, and founder-led teams." },
  { name: "Lever", domain: "jobs.lever.co", region: "ATS directory", kind: "ATS directory", url: "https://jobs.lever.co/", description: "Direct employer career pages powered by Lever." },
  { name: "Greenhouse", domain: "greenhouse.io", region: "ATS directory", kind: "ATS directory", url: "https://www.greenhouse.io/", description: "Official company career pages powered by Greenhouse." },
  { name: "Ashby", domain: "jobs.ashbyhq.com", region: "ATS directory", kind: "ATS directory", url: "https://jobs.ashbyhq.com/", description: "Employer career pages powered by Ashby." },
  { name: "TCS Careers", domain: "tcs.com", region: "India · Worldwide", kind: "Direct portal", url: "https://www.tcs.com/careers", description: "Official Tata Consultancy Services career portal." },
  { name: "Infosys Careers", domain: "infosys.com", region: "India · Worldwide", kind: "Direct portal", url: "https://www.infosys.com/careers", description: "Official Infosys opportunities and career resources." },
  { name: "Zoho Careers", domain: "zoho.com", region: "India · Worldwide", kind: "Direct portal", url: "https://www.zoho.com/careers/", description: "Official Zoho roles and company career information." },
  { name: "Freshworks Careers", domain: "freshworks.com", region: "India · Worldwide", kind: "Direct portal", url: "https://www.freshworks.com/company/careers/", description: "Official Freshworks job openings and benefits." },
  { name: "Remote OK", domain: "remoteok.com", region: "Worldwide · Remote", kind: "Direct portal", url: "https://remoteok.com/", description: "Remote-first roles across technology and design." },
  { name: "Workday", domain: "workday.com", region: "ATS directory", kind: "ATS directory", url: "https://www.workday.com/en-us/careers.html", description: "Employer career pages and Workday-powered openings." },
];

export const walkInPortals = [
  { name: "Microsoft India", detail: "Hybrid roles across Bengaluru, Hyderabad, Noida, Mumbai & Gurugram", url: "https://careers.microsoft.com/v2/global/en/locations/india.html", tag: "Official portal" },
  { name: "Google Careers", detail: "Search current roles by city, role, and employment type", url: "https://careers.google.com/jobs", tag: "Official portal" },
  { name: "TCS Careers", detail: "Check the official careers page for campus and experienced hiring", url: "https://www.tcs.com/careers", tag: "Official portal" },
  { name: "Infosys Careers", detail: "Explore official openings and graduate programs", url: "https://www.infosys.com/careers", tag: "Official portal" },
  { name: "Zoho Careers", detail: "Official Zoho roles and hiring updates", url: "https://www.zoho.com/careers/", tag: "Official portal" },
  { name: "Freshworks Careers", detail: "Official product, engineering, and operations openings", url: "https://www.freshworks.com/company/careers/", tag: "Official portal" },
];

export const categoryIcons: Record<string, string> = {
  Engineering: "code",
  "Data & AI": "sparkles",
  "DevOps & Cloud": "cloud",
  "Customer Engineering": "users",
  Design: "palette",
  Marketing: "megaphone",
  Finance: "chart",
  "Non-IT": "briefcase",
};
