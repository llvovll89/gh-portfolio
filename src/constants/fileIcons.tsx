import type { IconType } from "react-icons";
import { LuBookOpen, LuClock, LuFileText, LuFolderKanban, LuHistory, LuHouse, LuMail, LuUserRound, LuWrench } from "react-icons/lu";
import { SiReact } from "react-icons/si";
import { PATHS } from "../routes/route";

export type FileIconInfo = {
    Icon: IconType;
    colorClass: string;
    languageLabel: string;
    extension: ".tsx" | ".md";
};

const DEFAULT_FILE_ICON: FileIconInfo = {
    Icon: SiReact,
    colorClass: "text-primary",
    languageLabel: "TypeScript React",
    extension: ".tsx",
};

// 메뉴·탭에서 페이지를 아이콘만으로도 구분할 수 있게 파일 종류가 아닌 내용에 맞춘 아이콘을 사용
const page = (Icon: IconType): FileIconInfo => ({ ...DEFAULT_FILE_ICON, Icon, colorClass: "text-muted" });
const BLOG_ICON: FileIconInfo = { Icon: LuBookOpen, colorClass: "text-muted", languageLabel: "Markdown", extension: ".md" };

const FILE_ICON_MAP: Partial<Record<string, FileIconInfo>> = {
    [PATHS.DEFAULT]: page(LuHouse),
    [PATHS.PROJECTS]: page(LuFolderKanban),
    [PATHS.PROJECT_DETAIL]: page(LuFolderKanban),
    [PATHS.BLOG]: BLOG_ICON,
    [PATHS.BLOG_DETAIL]: BLOG_ICON,
    [PATHS.PROFILE]: page(LuUserRound),
    [PATHS.RESUME]: page(LuFileText),
    [PATHS.CONTACT]: page(LuMail),
    [PATHS.NOW]: page(LuClock),
    [PATHS.USES]: page(LuWrench),
    [PATHS.CHANGELOG]: page(LuHistory),
};

export const getFileIcon = (path: string): FileIconInfo => FILE_ICON_MAP[path] ?? DEFAULT_FILE_ICON;
