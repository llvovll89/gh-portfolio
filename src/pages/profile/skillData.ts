// 기술 스택 데이터 — 프로필과 이력서가 함께 사용
export const SKILL_GROUPS: readonly { title: string; items: readonly string[]; description: string; examples?: string }[] = [
    { title: "Frontend", items: ["React", "TypeScript", "Tailwind CSS", "Redux"], description: "frontend", examples: "frontendExamples" },
    { title: "Backend", items: ["Java", "Spring Boot", "PostgreSQL", "Oracle"], description: "backend" },
];
