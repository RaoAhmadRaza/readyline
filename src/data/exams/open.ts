/**
 * The exams whose practice, guide and mocks are ready. The others keep question 1, the check and its answers, and show
 * "Coming soon" where they would be bought or planned. To open an exam, add its address here.
 */
export const openExams: ReadonlySet<string> = new Set(["b2c-commerce-developer"]);

export const isExamOpen = (slug: string) => openExams.has(slug);
