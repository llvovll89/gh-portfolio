import { useUiText } from "../hooks/useUiText";
import { useState, useRef, useEffect } from "react";
import { LuShare2, LuLink, LuCheck, LuTwitter } from "react-icons/lu";
import { RiKakaoTalkFill } from "react-icons/ri";

interface ShareButtonProps {
    title: string;
    summary?: string;
    url?: string;
}

const BASE_URL = "https://kimgeonho.vercel.app";

export const ShareButton = ({ title, summary, url }: ShareButtonProps) => {
    const uiText = useUiText();
    const [copied, setCopied] = useState(false);
    const [open, setOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // URL 생성자로 공백·한글 slug를 percent-encoding (이미 인코딩된 pathname은 그대로 유지)
    const fullUrl = new URL(url ?? window.location.pathname, BASE_URL).href;
    const text = summary ? `${title}\n${summary}` : title;

    // 외부 클릭 시 닫기
    useEffect(() => {
        if (!open) return;
        const handler = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [open]);

    // Web Share API — 지원하는 환경(모바일 등)에서 네이티브 공유
    const handleNativeShare = async () => {
        try {
            await navigator.share({ title, text: summary ?? title, url: fullUrl });
        } catch {
            // 취소한 경우 무시
        }
    };

    // 링크 복사
    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(fullUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // 구형 브라우저 fallback
            const ta = document.createElement("textarea");
            ta.value = fullUrl;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
        setOpen(false);
    };

    // X(트위터) 공유
    const handleTwitter = () => {
        const tweet = encodeURIComponent(`${text}\n${fullUrl}`);
        window.open(`https://twitter.com/intent/tweet?text=${tweet}`, "_blank", "noopener,noreferrer");
        setOpen(false);
    };

    // 카카오톡 공유 (URL scheme — KakaoSDK 없이 앱 딥링크 사용)
    const handleKakao = () => {
        void navigator.clipboard.writeText(fullUrl).catch(() => {});
        window.open(
            `kakaotalk://msg/send?text=${encodeURIComponent(`${title}\n${fullUrl}`)}`,
            "_blank"
        );
        setOpen(false);
    };

    const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

    // 네이티브 공유 지원 환경: 버튼 하나로 바로 공유
    if (canNativeShare) {
        return (
            <button
                onClick={() => { void handleNativeShare(); }}
                aria-label={uiText("포스트 공유")}
                className={[
                    "flex min-h-11 items-center gap-1.5 px-3 rounded-md text-xs font-medium",
                    "text-muted",
                    "border border-line",
                    "hover:text-foreground",
                    "hover:border-primary/50",
                    "hover:bg-foreground/5",
                    "transition-all duration-200",
                ].join(" ")}
            >
                <LuShare2 className="w-3.5 h-3.5" />
                <span>{uiText("공유")}</span>
            </button>
        );
    }

    // 폴백: 드롭다운 메뉴
    return (
        <div ref={dropdownRef} className="relative">
            <button
                onClick={() => setOpen((v) => !v)}
                aria-label={uiText("공유 옵션")}
                aria-expanded={open}
                className={[
                    "flex min-h-11 items-center gap-1.5 px-3 rounded-md text-xs font-medium",
                    "text-muted",
                    "border border-line",
                    "hover:text-foreground",
                    "hover:border-primary/50",
                    "hover:bg-foreground/5",
                    "transition-all duration-200",
                    open ? "bg-foreground/5 border-primary/50" : "",
                ].join(" ")}
            >
                <LuShare2 className="w-3.5 h-3.5" />
                <span>{uiText("공유")}</span>
            </button>

            {open && (
                <div
                    role="menu"
                    className={[
                        "absolute right-0 top-full mt-1.5 z-50",
                        "w-44 rounded-xl overflow-hidden",
                        "bg-zinc-900",
                        "border border-zinc-700/60",
                        "shadow-xl shadow-black/40",
                        "animate-in fade-in slide-in-from-top-1 duration-150",
                    ].join(" ")}
                >
                    <button
                        role="menuitem"
                        onClick={() => { void handleCopy(); }}
                        className={[
                            "w-full flex items-center gap-2.5 px-4 py-2.5 text-sm",
                            "text-zinc-300",
                            "hover:bg-zinc-800",
                            "transition-colors duration-150",
                        ].join(" ")}
                    >
                        {copied
                            ? <LuCheck className="w-4 h-4 text-green-500" />
                            : <LuLink className="w-4 h-4" />
                        }
                        <span>{copied ? uiText("복사됨!") : uiText("링크 복사")}</span>
                    </button>

                    <div className="h-px bg-zinc-800" />

                    <button
                        role="menuitem"
                        onClick={handleTwitter}
                        className={[
                            "w-full flex items-center gap-2.5 px-4 py-2.5 text-sm",
                            "text-zinc-300",
                            "hover:bg-zinc-800",
                            "transition-colors duration-150",
                        ].join(" ")}
                    >
                        <LuTwitter className="w-4 h-4" />
                        <span>{uiText("X (트위터)")}</span>
                    </button>

                    <div className="h-px bg-zinc-800" />

                    <button
                        role="menuitem"
                        onClick={handleKakao}
                        className={[
                            "w-full flex items-center gap-2.5 px-4 py-2.5 text-sm",
                            "text-zinc-300",
                            "hover:bg-zinc-800",
                            "transition-colors duration-150",
                        ].join(" ")}
                    >
                        <RiKakaoTalkFill className="w-4 h-4 text-yellow-500" />
                        <span>{uiText("카카오톡")}</span>
                    </button>
                </div>
            )}
        </div>
    );
};
