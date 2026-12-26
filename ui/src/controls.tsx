import { memo } from "react";
import { SegmentedControl, TabBar } from "./ui";

/**
 * siboot polls state every 1.5 s, so memoize the segmented control and tab bar:
 * as long as their value/items/handler references stay put, polling re-renders
 * leave them alone.
 */
export const MemoSegmented = memo(SegmentedControl);
export const MemoTabBar = memo(TabBar);
