import { useUiText } from "../../../hooks/useUiText";
import { LuCircleAlert, LuGitPullRequest } from "react-icons/lu";
import { useGitSummary } from "../../../utils/gitSummary";

export const ProblemsTab = () => {
    const uiText = useUiText();
    const { items } = useGitSummary();

    if (items.length === 0) {
        return (
            <div className="h-full flex items-center justify-center text-xs text-muted font-mono">
                {uiText("문제가 없습니다")}</div>
        );
    }

    return (
        <div className="h-full overflow-y-auto scrolls font-mono text-2xs">
            {items.map((item) => (
                <a
                    key={`${item.repo}-${item.type}-${item.number}`}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 px-3 py-1.5 border-b border-foreground/5 hover:bg-foreground/5 transition-colors text-muted"
                >
                    {item.type === "issue" ? (
                        <LuCircleAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    ) : (
                        <LuGitPullRequest className="w-3.5 h-3.5 text-primary shrink-0" />
                    )}
                    <span className="text-muted shrink-0">{item.repo}</span>
                    <span className="truncate">
                        #{item.number} {item.title}
                    </span>
                </a>
            ))}
        </div>
    );
};
