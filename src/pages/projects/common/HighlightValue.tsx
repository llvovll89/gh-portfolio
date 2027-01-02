/** "10.3초 → 1.1초" 는 개선 전 값을 흐리게, 화살표가 없는 수치는 그대로 강조 */
export const HighlightValue = ({ value }: { value: string }) => {
    const [after, before] = value.split(" → ").reverse();
    return (
        <strong className="highlight-value">
            {before && <><span>{before}</span> <i aria-hidden="true">→</i> </>}
            {after}
        </strong>
    );
};
