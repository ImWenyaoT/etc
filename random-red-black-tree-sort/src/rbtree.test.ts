import { describe, expect, it } from "vitest";
import { RedBlackTree, shuffleRange, sortRandom } from "./rbtree.ts";

describe("RedBlackTree", () => {
  it("deduplicates, stays balanced, and yields sorted inorder values", () => {
    const tree = new RedBlackTree();
    for (const n of [5, 1, 9, 3, 5, 7, 2, 8, 4, 6]) {
      tree.insert(n);
    }
    expect(tree.inorder()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(tree.isValid()).toBe(true);
    expect(tree.height()).toBeLessThanOrEqual(6);
  });

  it("shuffles and sorts random range", () => {
    const summary = sortRandom(1_000);
    expect(summary.count).toBe(1_000);
    expect(summary.valid).toBe(true);
    expect(summary.sorted).toBe(true);
    expect(summary.height).toBeLessThanOrEqual(20);
  });

  it("produces a valid permutation in shuffleRange", () => {
    const arr = shuffleRange(20);
    expect(arr.toSorted((a, b) => a - b)).toEqual(
      Array.from({ length: 20 }, (_, i) => i),
    );
  });
});
