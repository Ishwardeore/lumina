const { Job } = require('../models');
const logger = require('../config/logger');

const seedJobs = async () => {
    const existingJobs = await Job.count();
    if (existingJobs > 0) return;

    const postedAt = new Date();

    await Job.bulkCreate([
        {
            title: 'Frontend Engineer, Growth Systems',
            companyName: 'NovaGrid Labs',
            companyLogo: 'https://ui-avatars.com/api/?name=NovaGrid+Labs&background=3b82f6&color=fff',
            salary: '$120k - $155k',
            experience: '3+ years',
            experienceLevel: 'Mid-Level',
            location: 'Remote, US',
            workType: 'Remote',
            employmentType: 'Full-time',
            skills: ['React', 'TypeScript', 'Tailwind CSS', 'A/B Testing', 'Accessibility'],
            description: 'Build polished, data-informed product surfaces for a fast-growing career intelligence platform. You will own high-traffic user journeys, collaborate with design, and ship experiments that improve activation and retention.',
            responsibilities: [
                'Create responsive React experiences with strong performance and accessibility standards.',
                'Partner with product and design to turn experiments into durable product patterns.',
                'Improve frontend observability, component quality, and release confidence.'
            ],
            requirements: [
                'Strong React and TypeScript fundamentals.',
                'Experience building production UI with design systems.',
                'Comfort reading analytics and translating insights into interface improvements.'
            ],
            companyOverview: 'NovaGrid Labs builds AI-assisted career tools used by students and professionals to move from intent to opportunity with less friction.',
            postedAt
        },
        {
            title: 'Backend API Engineer',
            companyName: 'HelioWorks',
            companyLogo: 'https://ui-avatars.com/api/?name=HelioWorks&background=14b8a6&color=fff',
            salary: '$135k - $170k',
            experience: '4+ years',
            experienceLevel: 'Senior',
            location: 'Austin, TX',
            workType: 'Hybrid',
            employmentType: 'Full-time',
            skills: ['Node.js', 'Express', 'PostgreSQL', 'Redis', 'System Design'],
            description: 'Design and operate APIs that power workflow automation for distributed energy teams. The role blends pragmatic backend engineering, thoughtful data modeling, and operational ownership.',
            responsibilities: [
                'Design secure REST APIs and background workflows for high-value customer operations.',
                'Improve database performance, reliability, and observability.',
                'Collaborate with frontend and platform teams on resilient product contracts.'
            ],
            requirements: [
                'Production experience with Node.js APIs and relational databases.',
                'Strong debugging instincts across application and infrastructure layers.',
                'Ability to write clear technical plans and mentor other engineers.'
            ],
            companyOverview: 'HelioWorks helps clean-energy operators coordinate field work, compliance, and customer communication from one operational hub.',
            postedAt
        },
        {
            title: 'AI Product Designer',
            companyName: 'SignalBloom',
            companyLogo: 'https://ui-avatars.com/api/?name=SignalBloom&background=8b5cf6&color=fff',
            salary: '$110k - $145k',
            experience: '2+ years',
            experienceLevel: 'Mid-Level',
            location: 'New York, NY',
            workType: 'On-site',
            employmentType: 'Full-time',
            skills: ['Product Design', 'Figma', 'User Research', 'AI UX', 'Prototyping'],
            description: 'Shape human-centered AI workflows for creative teams. You will design interfaces where suggestions, editing, review, and trust all need to feel effortless.',
            responsibilities: [
                'Lead end-to-end design for AI-assisted creation and review flows.',
                'Prototype interaction patterns and validate them with customers.',
                'Contribute to a refined design system with clear usage guidance.'
            ],
            requirements: [
                'Portfolio showing polished SaaS product work.',
                'Comfort designing for complex workflows and ambiguous AI states.',
                'Strong collaboration with engineers and product managers.'
            ],
            companyOverview: 'SignalBloom gives brand teams an AI workspace for campaign planning, content iteration, and review governance.',
            postedAt
        },
        {
            title: 'Cloud DevOps Engineer',
            companyName: 'OrbitLedger',
            companyLogo: 'https://ui-avatars.com/api/?name=OrbitLedger&background=0f172a&color=fff',
            salary: '$125k - $165k',
            experience: '3-5 years',
            experienceLevel: 'Mid-Level',
            location: 'Remote, US',
            workType: 'Remote',
            employmentType: 'Full-time',
            skills: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD'],
            description: 'Own deployment reliability for a fintech platform serving finance teams. You will improve infrastructure automation, release safety, and incident response practices.',
            responsibilities: [
                'Build and maintain infrastructure modules with Terraform.',
                'Improve CI/CD pipelines, deployment visibility, and rollback paths.',
                'Partner with engineering teams on reliability, cost, and security improvements.'
            ],
            requirements: [
                'Hands-on AWS and container orchestration experience.',
                'Strong scripting and infrastructure-as-code habits.',
                'Calm, clear incident communication.'
            ],
            companyOverview: 'OrbitLedger provides finance operations software for companies that need audit-ready automation without slowing their teams down.',
            postedAt
        },
        {
            title: 'Data Analyst, Customer Insights',
            companyName: 'MetricNest',
            companyLogo: 'https://ui-avatars.com/api/?name=MetricNest&background=22c55e&color=fff',
            salary: '$85k - $112k',
            experience: '1-3 years',
            experienceLevel: 'Entry-Level',
            location: 'Chicago, IL',
            workType: 'Hybrid',
            employmentType: 'Full-time',
            skills: ['SQL', 'Python', 'Tableau', 'Cohort Analysis', 'Experimentation'],
            description: 'Turn customer behavior into sharp product and go-to-market insights. You will build dashboards, answer strategic questions, and help teams make better decisions.',
            responsibilities: [
                'Analyze product funnels, customer segments, and campaign performance.',
                'Build trusted dashboards and recurring insight reports.',
                'Translate data into crisp recommendations for product and growth teams.'
            ],
            requirements: [
                'Strong SQL and spreadsheet fundamentals.',
                'Experience with BI tools and practical statistics.',
                'Clear written communication and business curiosity.'
            ],
            companyOverview: 'MetricNest helps SaaS teams understand conversion, retention, and expansion signals across their customer lifecycle.',
            postedAt
        }
    ]);

    logger.info('Seeded default Lumina job postings');
};

module.exports = { seedJobs };
