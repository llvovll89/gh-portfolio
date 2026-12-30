import { OptimizedImage } from "../../../components/OptimizedImage";
import type { Project } from "../projectData";
import { previewImage } from "./previewImage";

/** Real screenshots, framed separately from the full detail image. */
export const ProjectPreview = ({ project, eager = false }: { project: Project; eager?: boolean }) => (
    <div className={`project-preview${project.previewLayout ? ` project-preview-${project.previewLayout}` : ""}`}>
        <OptimizedImage style={{ viewTransitionName: `project-shot-${project.slug}` }} {...previewImage(project)} alt="" fetchPriority={eager ? "high" : undefined} loading={eager ? "eager" : "lazy"} decoding="async" />
    </div>
);
