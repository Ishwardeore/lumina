import { forwardRef, type ReactNode } from 'react';
import { ResumeData } from '../../types';

interface ATSViewProps {
    data: ResumeData;
}

const cleanText = (value?: string | null) => (
    String(value || '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
);

const hasItems = <T,>(items?: T[] | null): items is T[] => Array.isArray(items) && items.length > 0;

const splitBullets = (value?: string | null) => {
    const rawText = String(value || '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<li>/gi, '\n')
        .replace(/<\/li>/gi, '\n');

    const lines = rawText
        .split(/\r?\n|\u2022/)
        .map(line => cleanText(line).replace(/^[-*]+\s*/, '').replace(/^\d+[.)]\s*/, '').trim())
        .filter(Boolean);

    return lines.length > 1 ? lines : lines.slice(0, 1);
};

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className="mb-5 break-inside-avoid">
        <h2 className="text-[14pt] font-black uppercase tracking-normal border-b border-gray-400 pb-1 mb-3">
            {title}
        </h2>
        {children}
    </section>
);

const BulletText = ({ value }: { value?: string | null }) => {
    const bullets = splitBullets(value);

    if (!bullets.length) return null;

    if (bullets.length === 1) {
        return <p className="mt-1 text-[10.5pt] leading-[1.45]">{bullets[0]}</p>;
    }

    return (
        <ul className="mt-1 list-disc pl-7 space-y-1 text-[10.5pt] leading-[1.4]">
            {bullets.map((bullet, index) => (
                <li key={`${bullet}-${index}`}>{bullet}</li>
            ))}
        </ul>
    );
};

export const ATSView = forwardRef<HTMLDivElement, ATSViewProps>(({ data }, ref) => {
    const contactItems = [
        data.personalInfo.phone,
        data.personalInfo.email,
        data.personalInfo.linkedin,
        ...(data.personalInfo.links || [])
    ].map(cleanText).filter(Boolean);

    return (
        <div
            ref={ref}
            className="ats-resume self-start box-border h-auto overflow-visible bg-white w-full md:w-[210mm] min-h-[297mm] print:min-h-0 print:w-full px-8 py-8 md:px-[14mm] md:py-[13mm] shadow-sm print:shadow-none border print:border-0 font-sans text-black text-[10.5pt] leading-[1.45]"
        >
            <header className="mb-5">
                <h1 className="text-[22pt] leading-none font-black uppercase tracking-normal mb-3">
                    {cleanText(data.personalInfo.fullName) || 'Your Name'}
                </h1>
                {contactItems.length > 0 && (
                    <div className="space-y-0.5 font-semibold text-[10.5pt]">
                        {contactItems.map((item, index) => (
                            <div key={`${item}-${index}`}>{item}</div>
                        ))}
                    </div>
                )}
                <div className="border-t-[3px] border-black mt-6" />
            </header>

            {cleanText(data.summary) && (
                <Section title="Summary">
                    <p className="text-[10.5pt] leading-[1.5] text-justify">{cleanText(data.summary)}</p>
                </Section>
            )}

            {hasItems(data.skills) && (
                <Section title="Skills">
                    <ul className="grid grid-cols-1 md:grid-cols-3 gap-x-12 gap-y-2 list-disc pl-7 text-[10.5pt] font-semibold leading-[1.35]">
                        {data.skills.map(cleanText).filter(Boolean).map((skill, index) => (
                            <li key={`${skill}-${index}`}>{skill}</li>
                        ))}
                    </ul>
                </Section>
            )}

            {hasItems(data.education) && (
                <Section title="Education">
                    <div className="space-y-3">
                        {data.education.map((edu, index) => (
                            <div key={`${edu.school}-${index}`} className="break-inside-avoid">
                                <div className="flex justify-between gap-4 font-bold">
                                    <p>{cleanText(edu.degree)}</p>
                                    <p className="shrink-0">{cleanText(edu.year)}</p>
                                </div>
                                <p className="font-semibold">{cleanText(edu.school)}</p>
                            </div>
                        ))}
                    </div>
                </Section>
            )}

            {hasItems(data.experience) && (
                <Section title="Professional Experience">
                    <div className="space-y-5">
                        {data.experience.map((exp, index) => (
                            <div key={`${exp.title}-${exp.company}-${index}`} className="break-inside-avoid">
                                <div className="flex justify-between gap-4 font-bold">
                                    <p>{cleanText(exp.title)}</p>
                                    <p className="shrink-0">{cleanText(exp.duration)}</p>
                                </div>
                                <p className="font-semibold">{cleanText(exp.company)}</p>
                                <BulletText value={exp.description} />
                            </div>
                        ))}
                    </div>
                </Section>
            )}

            {hasItems(data.projects) && (
                <Section title="Projects">
                    <div className="space-y-4">
                        {data.projects.map((project, index) => (
                            <div key={`${project.name}-${index}`} className="break-inside-avoid">
                                <div className="flex justify-between gap-4 font-bold">
                                    <p>{cleanText(project.name)}</p>
                                    {cleanText(project.tech) && <p className="shrink-0">{cleanText(project.tech)}</p>}
                                </div>
                                <BulletText value={project.description} />
                            </div>
                        ))}
                    </div>
                </Section>
            )}

            {hasItems(data.certifications) && (
                <Section title="Certifications">
                    <div className="space-y-2">
                        {data.certifications.map((cert, index) => (
                            <div key={`${cert.name}-${index}`} className="flex justify-between gap-4">
                                <p>
                                    <span className="font-bold">{cleanText(cert.name)}</span>
                                    {cleanText(cert.issuer) && <span> - {cleanText(cert.issuer)}</span>}
                                </p>
                                {cleanText(cert.year) && <p className="font-bold shrink-0">{cleanText(cert.year)}</p>}
                            </div>
                        ))}
                    </div>
                </Section>
            )}

            <Section title="References">
                <p className="font-semibold">Available upon request</p>
            </Section>
        </div>
    );
});

ATSView.displayName = 'ATSView';
