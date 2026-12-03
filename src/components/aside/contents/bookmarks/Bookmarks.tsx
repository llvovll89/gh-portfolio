import { useUiText } from "../../../../hooks/useUiText";
import { useContext, useState, useEffect, useRef } from "react";
import { NavigationContext } from "../../../../context/NavigationContext";
import { useThemeStyle } from "../../../../hooks/useThemeStyle";
import { useHandlePushPath } from "../../../../hooks/useHandlePushPath";
import { useLocalStorage } from "../../../../hooks/useLocalStorage";
import {
    routesPath,
    DEFAULT,
    NOT_FOUND,
    BLOG_DETAIL,
} from "../../../../routes/route";
import {
    VscBookmark,
    VscTrash,
    VscAdd,
    VscStarFull,
} from "react-icons/vsc";
import { useTranslation } from "react-i18next";

interface Bookmark {
    id: string;
    path: string;
    name: string;
    addedAt: number;
}

const BOOKMARKS_STORAGE_KEY = "portfolio-bookmarks";
const BOOKMARKS_UPDATED_EVENT = "portfolio-bookmarks-updated";

export const Bookmarks = () => {
    const uiText = useUiText();
    const { selectedPathState } = useContext(NavigationContext);
    const { backgroundStyle, backgroundClass } = useThemeStyle();
    const handlePushPath = useHandlePushPath();
    const { t } = useTranslation();

    const [bookmarks, setBookmarks] = useLocalStorage<Bookmark[]>(
        BOOKMARKS_STORAGE_KEY,
        [],
    );
    const [showAddForm, setShowAddForm] = useState(false);
    const [customPath, setCustomPath] = useState("");
    const [customName, setCustomName] = useState("");

    const availablePages = routesPath.filter(
        (r) =>
            r.path !== NOT_FOUND &&
            r.path !== DEFAULT &&
            r.path !== BLOG_DETAIL && !r.path.includes(":"),
    );

    const isFirstRender = useRef(true);
    useEffect(() => {
        // localStorage 저장(useLocalStorage 내부 effect)이 끝난 뒤 이벤트를 알려야
        // 다른 리스너(예: Aside의 북마크 카운트)가 최신 값을 읽는다.
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        window.dispatchEvent(new Event(BOOKMARKS_UPDATED_EVENT));
    }, [bookmarks]);

    const saveBookmarks = (bks: Bookmark[]) => {
        setBookmarks(bks);
    };

    const handleAddBookmark = (path: string, name: string) => {
        const exists = bookmarks.some((bk) => bk.path === path);
        if (exists) {
            alert(uiText("이미 추가된 북마크입니다."));
            return;
        }

        const bookmark: Bookmark = {
            id: Date.now().toString(),
            path,
            name,
            addedAt: Date.now(),
        };

        saveBookmarks([...bookmarks, bookmark]);
        setShowAddForm(false);
        setCustomPath("");
        setCustomName("");
    };

    const handleRemoveBookmark = (id: string) => {
        const updated = bookmarks.filter((bk) => bk.id !== id);
        saveBookmarks(updated);
    };

    const handleClickBookmark = (path: string) => {
        handlePushPath(path);
    };

    return (
        <section
            className={`w-full flex flex-col ${backgroundClass} overflow-hidden`}
            style={backgroundStyle}
        >
            <header className="w-full h-10 px-3 flex items-center justify-between text-xs text-foreground overflow-hidden tracking-[1px]">
                <span>{t("bookmarks.title")}</span>
                <button
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="hover:bg-primary/20 p-1 rounded transition-colors"
                    aria-label={t("common.add")}
                >
                    <VscAdd className="w-4 h-4" />
                </button>
            </header>

            <div className="w-full h-[calc(100%-40px)] overflow-y-auto">
                {showAddForm && (
                    <div className="p-3 border-b border-sub-gary/30 space-y-3">
                        <p className="text-2xs text-muted mb-2">
                            {t("bookmarks.selectPage")}
                        </p>

                        {/* 커스텀 북마크 추가 */}
                        <div className="space-y-2 pb-2 border-b border-sub-gary/20">
                            <input
                                type="text"
                                placeholder={uiText("북마크 이름 (예: React 블로그)")}
                                value={customName}
                                onChange={(e) => setCustomName(e.target.value)}
                                className="w-full px-2 py-1.5 text-xs bg-sub-gary/20 text-foreground rounded border border-foreground/10 focus:border-primary/50 focus:outline-none placeholder:text-muted"
                            />
                            <input
                                type="text"
                                placeholder={uiText("경로 (예: /blog/react-hooks)")}
                                value={customPath}
                                onChange={(e) => setCustomPath(e.target.value)}
                                className="w-full px-2 py-1.5 text-xs bg-sub-gary/20 text-foreground rounded border border-foreground/10 focus:border-primary/50 focus:outline-none placeholder:text-muted"
                            />
                            <button
                                onClick={() => {
                                    if (customName.trim() && customPath.trim()) {
                                        handleAddBookmark(customPath.trim(), customName.trim());
                                    } else {
                                        alert(uiText("이름과 경로를 모두 입력해주세요."));
                                    }
                                }}
                                className="w-full px-2 py-1.5 text-xs bg-primary/80 text-foreground rounded hover:bg-primary transition-colors"
                            >
                                {uiText("커스텀 북마크 추가")}</button>
                        </div>

                        {/* 기존 페이지 목록 */}
                        <p className="text-2xs text-muted">{uiText("또는 페이지에서 선택:")}</p>
                        <ul className="space-y-1">
                            {availablePages.map((page) => (
                                <li key={page.path}>
                                    <button
                                        onClick={() =>
                                            handleAddBookmark(page.path, t(`routes.${page.name}`))
                                        }
                                        className="w-full text-left px-2 py-1.5 text-xs bg-sub-gary/20 text-foreground rounded hover:bg-primary/20 transition-colors"
                                    >
                                        {t(page.name)}
                                    </button>
                                </li>
                            ))}
                        </ul>
                        <button
                            onClick={() => {
                                setShowAddForm(false);
                                setCustomPath("");
                                setCustomName("");
                            }}
                            className="w-full mt-2 px-2 py-1 text-xs bg-sub-gary/20 text-foreground rounded hover:bg-sub-gary/30 transition-colors"
                        >
                            {t("common.cancel")}
                        </button>
                    </div>
                )}

                {bookmarks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-muted text-xs p-3">
                        <VscBookmark className="w-12 h-12 mb-2 opacity-30" />
                        <p>{t("bookmarks.noBookmarks")}</p>
                        <p className="text-2xs mt-1">{t("bookmarks.addPrompt")}</p>
                    </div>
                ) : (
                    <ul className="w-full">
                        {bookmarks.map((bookmark) => (
                            <li
                                key={bookmark.id}
                                className={`${selectedPathState.state === bookmark.path
                                        ? "bg-sub-gary/20"
                                        : ""
                                    } w-full flex items-center gap-2 px-3 py-2 text-foreground cursor-pointer text-xs hover:bg-primary/20 border-b border-sub-gary/30`}
                            >
                                <VscStarFull className="w-4 h-4 text-yellow-400 shrink-0" />
                                <button
                                    type="button"
                                    onClick={() => handleClickBookmark(bookmark.path)}
                                    className="flex-1 truncate text-left"
                                >
                                    {bookmark.name}
                                </button>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleRemoveBookmark(bookmark.id);
                                    }}
                                    className="hover:bg-primary/20 p-1 rounded transition-colors shrink-0"
                                    aria-label={t("common.delete")}
                                >
                                    <VscTrash className="w-3 h-3 text-muted hover:text-foreground" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
};
