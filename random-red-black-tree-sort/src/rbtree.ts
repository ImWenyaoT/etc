interface TreeNode {
  val: number;
  red: boolean;
  left: TreeNode | null;
  right: TreeNode | null;
}

export interface SortSummary {
  count: number;
  height: number;
  valid: boolean;
  sorted: boolean;
  insertMs: number;
  traverseMs: number;
}

const isRed = (node: TreeNode | null): boolean => node !== null && node.red;

/** Fisher-Yates shuffle (LeetCode 384). */
export function shuffleRange(count: number, rng = Math.random): number[] {
  const nums = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [nums[i], nums[j]] = [nums[j]!, nums[i]!];
  }
  return nums;
}

/** Left-leaning Red-Black Tree storing unique integers. */
export class RedBlackTree {
  private root: TreeNode | null = null;

  insert(val: number): void {
    this.root = insertNode(this.root, val);
    this.root.red = false;
  }

  /** Iterative inorder traversal using an explicit stack (LeetCode 94). */
  inorder(): number[] {
    const out: number[] = [];
    const stack: TreeNode[] = [];
    let curr = this.root;
    while (curr !== null || stack.length > 0) {
      while (curr !== null) {
        stack.push(curr);
        curr = curr.left;
      }
      curr = stack.pop()!;
      out.push(curr.val);
      curr = curr.right;
    }
    return out;
  }

  /** Maximum depth of binary tree (LeetCode 104). */
  height(): number {
    const depth = (node: TreeNode | null): number =>
      node === null ? 0 : 1 + Math.max(depth(node.left), depth(node.right));
    return depth(this.root);
  }

  /** Validate BST bounds (LeetCode 98) plus red-black invariants. */
  isValid(): boolean {
    if (isRed(this.root)) return false;

    const check = (
      node: TreeNode | null,
      lo: number,
      hi: number,
    ): number | null => {
      if (node === null) return 1;
      if (node.val <= lo || node.val >= hi) return null;
      if (node.red && (isRed(node.left) || isRed(node.right))) return null;

      const leftBh = check(node.left, lo, node.val);
      const rightBh = check(node.right, node.val, hi);
      if (leftBh === null || rightBh === null || leftBh !== rightBh) {
        return null;
      }
      return leftBh + (node.red ? 0 : 1);
    };

    return check(this.root, -Infinity, Infinity) !== null;
  }
}

function rotateLeft(h: TreeNode): TreeNode {
  const x = h.right!;
  h.right = x.left;
  x.left = h;
  x.red = h.red;
  h.red = true;
  return x;
}

function rotateRight(h: TreeNode): TreeNode {
  const x = h.left!;
  h.left = x.right;
  x.right = h;
  x.red = h.red;
  h.red = true;
  return x;
}

function flipColors(h: TreeNode): void {
  h.red = !h.red;
  h.left!.red = !h.left!.red;
  h.right!.red = !h.right!.red;
}

function insertNode(h: TreeNode | null, val: number): TreeNode {
  if (h === null) return { val, red: true, left: null, right: null };

  if (val < h.val) h.left = insertNode(h.left, val);
  else if (val > h.val) h.right = insertNode(h.right, val);
  else return h;

  let node = h;
  if (isRed(node.right) && !isRed(node.left)) node = rotateLeft(node);
  if (isRed(node.left) && isRed(node.left!.left)) node = rotateRight(node);
  if (isRed(node.left) && isRed(node.right)) flipColors(node);
  return node;
}

export function sortRandom(count: number, rng = Math.random): SortSummary {
  if (!Number.isInteger(count) || count < 1 || count > 1_000_000) {
    throw new RangeError("count must be an integer between 1 and 1000000");
  }

  const input = shuffleRange(count, rng);
  const tree = new RedBlackTree();

  const t0 = performance.now();
  for (const val of input) tree.insert(val);
  const insertMs = performance.now() - t0;

  const t1 = performance.now();
  const values = tree.inorder();
  const traverseMs = performance.now() - t1;

  const sorted =
    values.length === count &&
    values.every((v, i) => i === 0 || values[i - 1]! < v);

  return {
    count,
    height: tree.height(),
    valid: tree.isValid(),
    sorted,
    insertMs,
    traverseMs,
  };
}
