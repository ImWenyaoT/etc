import { z } from "zod";

export const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,20}$/, "账号需为 3~20 位字母、数字或下划线");

export const registerSchema = z.strictObject({
  handle: handleSchema,
  displayName: z.string().trim().min(1, "请输入昵称").max(80),
  password: z.string().min(8, "密码至少 8 位").max(128),
});

export const loginSchema = z.strictObject({
  handle: handleSchema,
  password: z.string().min(8).max(128),
});

export const createPostSchema = z.strictObject({
  body: z.string().trim().min(1, "内容不能为空").max(280, "最多 280 字"),
});

export const uuidSchema = z.uuid();

export interface User {
  id: string;
  handle: string;
  displayName: string;
  createdAt: string;
  followerCount: number;
  followingCount: number;
  followedByMe: boolean;
}

export interface Post {
  id: string;
  body: string;
  createdAt: string;
  author: Pick<User, "id" | "handle" | "displayName">;
  likeCount: number;
  likedByMe: boolean;
}
