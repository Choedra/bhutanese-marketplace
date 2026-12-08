import type { Metadata } from "next";
import { PostScreen } from "@/src/post/PostScreen";

export const metadata: Metadata = { title: "Post a listing" };

export default function PostPage() {
  return <PostScreen />;
}
