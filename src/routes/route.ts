import {lazy, type ComponentType, type LazyExoticComponent} from "react";

const Default = lazy(() => import("../pages/default/Default").then((m) => ({default: m.Default})));
const Projects = lazy(() => import("../pages/projects/Projects").then((m) => ({default: m.Projects})));
const ProjectDetail = lazy(() => import("../pages/projects/ProjectDetail").then((m) => ({default: m.ProjectDetail})));
const Blog = lazy(() => import("../pages/blog/Blog").then((m) => ({default: m.Blog})));
const Detail = lazy(() => import("../pages/blog/contents/Detail").then((m) => ({default: m.Detail})));
const Resume = lazy(() => import("../pages/resume/Resume").then((m) => ({default: m.Resume})));
const Now = lazy(() => import("../pages/now/Now").then((m) => ({default: m.Now})));
const Changelog = lazy(() => import("../pages/changelog/Changelog").then((m) => ({default: m.Changelog})));
const Uses = lazy(() => import("../pages/uses/Uses").then((m) => ({default: m.Uses})));
const Contact = lazy(() => import("../pages/contact/Contact").then((m) => ({default: m.Contact})));
const Profile = lazy(() => import("../pages/profile/Profile").then((m) => ({default: m.Profile})));
const NotFound = lazy(() => import("../pages/notfound/NotFound").then((m) => ({default: m.NotFound})));

export const PATHS = {
    DEFAULT: "/",
    PROJECTS: "/projects",
    PROJECT_DETAIL: "/projects/:slug",
    CONTACT: "/contact",
    PROFILE: "/profile",
    BLOG: "/blog",
    BLOG_DETAIL: "/blog/:slug",
    RESUME: "/resume",
    USES: "/uses",
    NOW: "/now",
    CHANGELOG: "/changelog",
    NOT_FOUND: "*",
} as const;

export const DEFAULT = PATHS.DEFAULT;
export const PROJECTS = PATHS.PROJECTS;
export const CONTACT = PATHS.CONTACT;
export const PROFILE = PATHS.PROFILE;
export const BLOG = PATHS.BLOG;
export const BLOG_DETAIL = PATHS.BLOG_DETAIL;
export const RESUME = PATHS.RESUME;
export const USES = PATHS.USES;
export const NOW = PATHS.NOW;
export const CHANGELOG = PATHS.CHANGELOG;
export const NOT_FOUND = PATHS.NOT_FOUND;

export type RoutePath = (typeof PATHS)[keyof typeof PATHS];

export type AppRoute = {
    path: RoutePath;
    name: string;
    icon?: string;
    component: ComponentType | LazyExoticComponent<ComponentType>;
};

export const routesPath = [
    {path: PATHS.DEFAULT, name: "home", icon: "", component: Default},
    {path: PATHS.PROJECTS, name: "projects", icon: "", component: Projects},
    {path: PATHS.PROJECT_DETAIL, name: "projectDetail", icon: "", component: ProjectDetail},
    {path: PATHS.PROFILE, name: "profile", icon: "", component: Profile},
    {path: PATHS.BLOG, name: "blog", icon: "", component: Blog},
    {path: PATHS.BLOG_DETAIL, name: "blogDetail", icon: "", component: Detail},
    {path: PATHS.RESUME, name: "resume", icon: "", component: Resume},
    {path: PATHS.NOW, name: "now", icon: "", component: Now},
    {path: PATHS.USES, name: "uses", icon: "", component: Uses},
    {path: PATHS.CHANGELOG, name: "changelog", icon: "", component: Changelog},
    {path: PATHS.CONTACT, name: "contact", icon: "", component: Contact},
    {path: PATHS.NOT_FOUND, name: "notFound", icon: "", component: NotFound},
] satisfies ReadonlyArray<AppRoute>;
