import {Contents} from "../../components/contents/Contents";
import {Header} from "../../components/header/Header";
import {Aside} from "../../components/aside/Aside";
import {MainContents} from "./contents/main/MainContents";
import {MarchFirstOverlay} from "./MarchFirstOverlay";
import {useSeoMeta} from "../../hooks/useSeoMeta";

export const Default = () => {
    // 다른 페이지에서 클라이언트 이동 시 이전 title·noindex 가 남지 않도록 기본값으로 덮어씀
    useSeoMeta({url: "/"});
    return (
        <>
            <Header />
            <Aside />
            <Contents>
                <MainContents />
            </Contents>
            <MarchFirstOverlay />
        </>
    );
};
