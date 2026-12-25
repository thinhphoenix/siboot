import { memo } from "react";
import { SegmentedControl, TabBar } from "glisse";

/**
 * Glisse's segmented control and tab bar run lens/physics work when they
 * re-render. siboot polls state every 1.5 s, so memoize them: as long as their
 * value/items/handler references stay put, polling re-renders leave them alone.
 */
export const MemoSegmented = memo(SegmentedControl);
export const MemoTabBar = memo(TabBar);
