/** BlogCard 레이아웃과 동일한 구조의 Skeleton */
export const BlogCardSkeleton = () => (
    <li className="list-none">
        <div className="space-y-2.5 border-b border-line px-1 py-4 sm:px-3">
            <div className="skeleton h-5 w-3/4 rounded" />
            <div className="skeleton h-3.5 w-full rounded" />
            <div className="skeleton h-3 w-40 rounded" />
        </div>
    </li>
);

const SKELETON_COUNT = 6;

export const BlogListSkeleton = () => (
    <ul className="flex flex-col">
        {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <BlogCardSkeleton key={i} />
        ))}
    </ul>
);
